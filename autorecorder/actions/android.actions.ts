/**
 * Demo segment on the Android emulator. The recorder's browser shows the device mirror
 * (android-mirror.ts); everything the "person" does goes to the device through adb: open the page by
 * deep link, tap the composer, paste the prompt, tap send, wait for the screen to settle. With a
 * browser page (a take), the cursor glides to the matching spot on the mirrored screen before each tap,
 * so the clip reads like someone clicking in the emulator window. Without one (tools/probe-android.mts)
 * the same steps run with no cursor.
 *
 * Verdicts: red box, app died, no new text after the prompt -> ctx.fail.
 * Per-page prompt, send label and extra steps: tools/probe-prompts.json (read per take).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Page } from 'playwright';
import { type ActionContext, type PageActionHandler, type PageRecordConfig } from '../core/types';
import { humanClick, humanGlide, sleep } from '../core/overlays/cursor';
import { checkpoint, mark } from '../core/timeline';
import {
  appAlive, byLabel, center, dump, inputText, isRedbox, openDeepLink, screencap, sh, tapXY, texts, withDeviceLock,
  type UiNode,
} from './adb';

const log = (what: string, detail = '') => console.log(`   📱 ${what}${detail ? `: ${detail}` : ''}`);

/** Steps before the prompt or after the reply: tap a node by its text, wait N seconds, or wait for a text. */
type ThenStep = {
  tap?: string; wait?: number; waitfor?: string; timeout?: number;
  /** device px (or fractions <= 1 of the screen): x1,y1,x2,y2 */ swipe?: [number, number, number, number];
  /** press Back only while the soft keyboard is up */ hideKeyboard?: boolean;
  /** swipe a bottom sheet up (up to N times) until a text field shows */ revealInput?: number;
};
export type PromptCfg = {
  prompt?: string; tap?: string; settle?: number; timeout?: number; noInput?: boolean; then?: ThenStep[];
  /** steps before typing (e.g. open a modal) */ before?: ThenStep[];
  /** which text field is the chat composer */ input?: 'first' | 'last';
  /** hide the soft keyboard before tapping Send (a composer under the keyboard) */ hideKeyboardBeforeSend?: boolean;
  /** a text that must be on screen at the end (the page's visible result) */ expect?: string;
};

/** Probe only (PROBE_SHOT_DIR set by tools/probe-android.mts): a device screenshot and the node list at a step. */
function shot(name: string, nodes?: UiNode[]): void {
  const dir = process.env.PROBE_SHOT_DIR;
  if (!dir) return;
  try { writeFileSync(join(dir, `${name}.png`), screencap()); } catch {}
  if (nodes) try { writeFileSync(join(dir, `${name}.nodes.json`), JSON.stringify(nodes, null, 1)); } catch {}
}

/**
 * React Native's LogBox warning toast ("Open debugger to view warnings.", here the dev client's own "Cannot
 * connect to Metro" notice; an error toast is never closed) sits over the bottom of the screen and its wrapper takes the taps meant for a
 * composer at the bottom edge. Close it with its x, as a person would.
 */
async function dismissWarningToast(): Promise<void> {
  const toast = dump().nodes.find((n) => n.cls.endsWith('ViewGroup') && /open debugger to view warnings/i.test(n.desc || n.text));
  if (!toast) return;
  const [x1, y1, x2, y2] = toast.bounds;
  tapXY(x2 - 22, Math.round((y1 + y2) / 2)); log('tap', 'close the warning toast');
  await sleep(1000);
}

const METRO_DOWN = /cannot connect to metro|disconnected from metro|fast refresh disconnected|unable to load script|development server returned response error/i;

function findText(nodes: UiNode[], label: string): UiNode | undefined {
  const l = label.trim().toLowerCase();
  return byLabel(nodes, label) ?? nodes.find((n) => (n.text || n.desc).toLowerCase().includes(l) && n.bounds[2] > n.bounds[0]);
}
async function waitForText(label: string, timeoutS: number): Promise<UiNode | undefined> {
  const end = Date.now() + timeoutS * 1000;
  for (;;) {
    const n = findText(dump().nodes, label);
    if (n || Date.now() > end) return n;
    await sleep(1500);
  }
}
/** Device size as uiautomator sees it (bounds and screenshots use the same pixels). */
function deviceSize(nodes: UiNode[]): { w: number; h: number } {
  const root = nodes[0]?.bounds;
  return root && root[2] > 0 ? { w: root[2], h: root[3] } : { w: 1080, h: 2400 };
}
function toDevicePx(v: [number, number, number, number]): [number, number, number, number] {
  if (v.some((x) => x > 1)) return v;
  const { w, h } = deviceSize(dump().nodes);
  return [Math.round(v[0] * w), Math.round(v[1] * h), Math.round(v[2] * w), Math.round(v[3] * h)];
}

/** Device pixel -> viewport point on the mirrored screen (<img id="screen">, object-fit: contain). */
async function toViewport(page: Page, x: number, y: number, devW: number, devH: number): Promise<{ x: number; y: number } | null> {
  return page.evaluate(([dx, dy, dw, dh]) => {
    const img = document.getElementById('screen') as HTMLImageElement | null;
    if (!img) return null;
    const r = img.getBoundingClientRect();
    const s = Math.min(r.width / dw, r.height / dh);
    const ox = r.left + (r.width - dw * s) / 2, oy = r.top + (r.height - dh * s) / 2;
    return { x: ox + dx * s, y: oy + dy * s };
  }, [x, y, devW, devH]).catch(() => null);
}

/** Glide to a node on the mirrored screen and click (visual only, takes only), then tap it on the device. */
async function tapNode(page: Page | null, node: UiNode, what: string, devW: number, devH: number): Promise<void> {
  const [x, y] = center(node);
  if (page) {
    mark('click', what);
    const pt = await toViewport(page, x, y, devW, devH);
    if (pt) { await humanGlide(page, pt.x, pt.y, 22); await humanClick(page); }
  }
  tapXY(x, y);
  log('tap', `${what} (${x},${y})`);
}

async function runStep(page: Page | null, step: ThenStep, ctx: ActionContext): Promise<void> {
  if (step.waitfor) {
    const n = await waitForText(step.waitfor, step.timeout ?? 60);
    log('waitfor', `${step.waitfor}: ${n ? 'ok' : 'timeout'}`);
    if (!n) ctx.warn(`"${step.waitfor}" never showed up on screen`);
  }
  if (step.tap) {
    const n = await waitForText(step.tap, step.timeout ?? 10);
    if (n) { const d = deviceSize(dump().nodes); await tapNode(page, n, step.tap, d.w, d.h); }
    else ctx.warn(`No "${step.tap}" on screen to tap`);
    await sleep(1500);
  }
  if (step.hideKeyboard && /mInputShown=true/.test(sh('dumpsys input_method'))) { sh('input keyevent 4'); log('key', 'back (hide keyboard)'); await sleep(1000); }
  if (step.swipe) { const [a, b, c, d] = toDevicePx(step.swipe); sh(`input swipe ${a} ${b} ${c} ${d} 600`); log('swipe', `${a},${b},${c},${d}`); await sleep(1500); }
  if (step.revealInput) {
    for (let i = 0; i < step.revealInput && !dump().nodes.some((n) => n.cls.endsWith('EditText')); i++) {
      const [a, b, c, d] = toDevicePx([0.5, 0.8, 0.5, 0.15]);
      sh(`input swipe ${a} ${b} ${c} ${d} 600`); log('swipe', `reveal input ${i + 1}`); await sleep(2500);
    }
  }
  if (step.wait) await sleep(step.wait * 1000);
}

/** tools/probe-prompts.json, read per take so edits apply without a restart. */
export function promptFor(root: string, config: Pick<PageRecordConfig, 'id' | 'prompt'>): PromptCfg {
  const file = join(root, 'tools', 'probe-prompts.json');
  let all: Record<string, PromptCfg> = {};
  try { if (existsSync(file)) all = JSON.parse(readFileSync(file, 'utf8')); } catch {}
  const p = all[config.id] ?? {};
  return { ...p, prompt: p.prompt ?? config.prompt, tap: p.tap ?? '↑' };
}

/**
 * AUTORECORDER §1: on the emulator the prompt is pasted in one go (a single adb `input text`).
 * ANDROID_TYPE=human types it a few characters at a time instead.
 */
export async function pastePrompt(prompt: string): Promise<void> {
  if (process.env.ANDROID_TYPE === 'human') {
    for (let i = 0; i < prompt.length;) {
      const n = 1 + Math.floor(Math.random() * 3);
      inputText(prompt.slice(i, i + n));
      i += n;
      await sleep(60 + Math.random() * 120);
    }
    return;
  }
  await sleep(300 + Math.random() * 300);
  inputText(prompt);
  await sleep(400);
}

export type AndroidOutcome = { texts: string[]; fresh: string[]; redbox: string[]; alive: boolean; sent: boolean };

async function reopen(page: Page | null, id: string, cfg: PromptCfg, ctx: ActionContext): Promise<void> {
  openDeepLink(id);
  await sleep(10000);
  for (const step of cfg.before ?? []) await runStep(page, step, ctx);
}

/**
 * The Android take: deep link, prompt, send, settle, optional follow-up steps. `page` is the recorder's
 * browser page (cursor on the mirror) or null (probe). The device lock is held for the whole demo.
 */
export async function runAndroidChat(page: Page | null, config: Pick<PageRecordConfig, 'id' | 'prompt'>, root: string, ctx: ActionContext): Promise<AndroidOutcome> {
  return withDeviceLock(root, async () => {
    const cfg = promptFor(root, config);
    const timeoutMs = (cfg.timeout ?? 120) * 1000;
    const settleMs = (cfg.settle ?? 12) * 1000;

    // Home screen first, so the previous page's screen isn't on camera while the deep link loads.
    sh('input keyevent 3'); await sleep(1500);
    openDeepLink(config.id);
    log('deeplink', `copilotqa://page/${config.id}`);
    await sleep(6000);
    for (const step of cfg.before ?? []) await runStep(page, step, ctx);

    let screen = dump();
    // The dev build can miss Metro on the first load, or get a 500 while Metro indexes new modules: reopen.
    for (let r = 0; r < 3 && texts(screen.nodes).some((t) => METRO_DOWN.test(t)); r++) {
      log('metro not reachable or bundle failed, reopening', `retry ${r + 1}`);
      await sleep(8000);
      await reopen(page, config.id, cfg, ctx);
      screen = dump();
    }
    // The dev build loads its JS bundle from Metro first: wait for the composer.
    if (cfg.prompt && !cfg.noInput) {
      const until = Date.now() + 90_000;
      while (!screen.nodes.some((n) => n.cls.endsWith('EditText')) && Date.now() < until) {
        await sleep(2000);
        screen = dump();
        if (texts(screen.nodes).some((t) => METRO_DOWN.test(t))) { await reopen(page, config.id, cfg, ctx); screen = dump(); }
      }
      // The Metro banner can also come up only after the composer did (the dev client lost Metro while the
      // page loaded): settle a few seconds, then restart the app on the page and wait again, up to 2 times.
      for (let r = 0; r < 2; r++) {
        await sleep(4000);
        screen = dump();
        if (!texts(screen.nodes).some((t) => METRO_DOWN.test(t))) break;
        log('metro disconnected after load, restarting the app on the page', `retry ${r + 1}`);
        await reopen(page, config.id, cfg, ctx);
        screen = dump();
        const until2 = Date.now() + 90_000;
        while (!screen.nodes.some((n) => n.cls.endsWith('EditText')) && Date.now() < until2) { await sleep(2000); screen = dump(); }
      }
    }
    const t0 = Date.now(); // the reply timeout starts once the page is up
    const { w, h } = deviceSize(screen.nodes);
    let sent = false;
    let baseline: string[] = [];

    if (cfg.prompt && !cfg.noInput) {
      const inputs = screen.nodes.filter((n) => n.cls.endsWith('EditText'));
      const input = cfg.input === 'last' ? inputs[inputs.length - 1] : inputs[0];
      if (!input) {
        ctx.fail(`No text input on the app screen (saw: ${texts(screen.nodes).slice(0, 8).join(' | ').slice(0, 200)})`);
      } else {
        await tapNode(page, input, 'composer', w, h);
        await sleep(600);
        if (page) mark('action', `type: ${cfg.prompt}`);
        await pastePrompt(cfg.prompt);
        await sleep(700);
        if (cfg.hideKeyboardBeforeSend && /mInputShown=true/.test(sh('dumpsys input_method'))) {
          sh('input keyevent 4'); log('key', 'back (hide keyboard before send)'); await sleep(1200);
        }
        await dismissWarningToast();
        screen = dump();
        const label = cfg.tap!;
        const btn = byLabel(screen.nodes, label) ?? byLabel(screen.nodes, label === 'Send' ? '↑' : 'Send');
        baseline = texts(screen.nodes); // a fast reply can land within the wait below
        shot('pre-send', screen.nodes);
        if (btn) await tapNode(page, btn, `send (${label})`, w, h);
        else { sh('input keyevent 66'); log('key', 'enter (no send button)'); }
        sent = true;
        await sleep(2000);
        shot('post-send', dump().nodes);
        // The prompt still in the composer: the tap missed (a composer at the bottom edge): tap its upper part.
        for (let k = 0; k < 3; k++) {
          const now = dump().nodes;
          const b2 = byLabel(now, label);
          if (!b2 || !now.some((n) => n.cls.endsWith('EditText') && n.text === cfg.prompt)) break;
          const x = Math.round((b2.bounds[0] + b2.bounds[2]) / 2), y = b2.bounds[1] + Math.max(2, Math.round((b2.bounds[3] - b2.bounds[1]) / 4));
          tapXY(x, y); log('tap', `send again (${label})`);
          await sleep(3000);
        }
      }
    } else if (cfg.tap && cfg.noInput) {
      baseline = texts(screen.nodes);
      const btn = byLabel(screen.nodes, cfg.tap) ?? (await waitForText(cfg.tap, 90));
      if (btn) { await tapNode(page, btn, cfg.tap, w, h); sent = true; }
      else ctx.fail(`No "${cfg.tap}" button on screen`);
    }

    // Settle: visible text stops changing for settleMs, or the timeout.
    let last = JSON.stringify(texts(dump().nodes)), stableSince = Date.now();
    while (Date.now() - t0 < timeoutMs) {
      await sleep(3000);
      const now = JSON.stringify(texts(dump().nodes));
      if (now !== last) { last = now; stableSince = Date.now(); }
      else if (Date.now() - stableSince >= settleMs) break;
    }

    for (const step of cfg.then ?? []) await runStep(page, step, ctx);

    const finalTexts = texts(dump().nodes);
    const alive = appAlive();
    const red = finalTexts.filter(isRedbox);
    const fresh = finalTexts.filter((t) => !baseline.includes(t) && t !== cfg.prompt && !/^(Send|↑|Stop|Replying\.\.\.)$/.test(t));
    // A system dialog from the keyboard ("Allow Gboard to record audio?") means the Send tap landed on the
    // keyboard's mic key, not the app: the prompt was never sent. Harness trouble, never a reply.
    const imeDialog = finalTexts.find((t) => /^Allow .+ to record audio\?$/i.test(t));
    if (imeDialog) {
      ctx.fail(`The Send tap hit the keyboard (system dialog "${imeDialog}"): set hideKeyboardBeforeSend for this page`);
      try { sh('input keyevent 4'); } catch {}
    }

    void checkpoint('app-alive', 'app process still running', () => alive);
    void checkpoint('no-redbox', 'no red box on screen', () => red.length === 0);
    if (!alive) ctx.fail('The app process died during the take');
    if (red.length) { if (page) mark('error', red[0]); ctx.fail(`Red box on screen: ${red.slice(0, 3).join(' | ')}`); }
    if (sent) {
      void checkpoint('reply', 'new text on screen after the prompt', () => fresh.join(' | ').slice(0, 300) || null);
      if (!fresh.length && !red.length && !imeDialog) ctx.fail('The agent never replied (screen unchanged after sending the prompt)');
    }
    if (cfg.expect && sent && !red.length) {
      const hit = finalTexts.some((t) => t.toLowerCase().includes(cfg.expect!.toLowerCase()));
      void checkpoint(`ui:${config.id}`, `"${cfg.expect}" on screen`, () => hit);
      if (!hit) ctx.fail(`The page's result never showed: no "${cfg.expect}" on screen`);
    }
    if (page) await sleep(1500);
    return { texts: finalTexts, fresh, redbox: red, alive, sent };
  });
}

export const runAndroidStandard: PageActionHandler = async (page, config, root, ctx) => {
  await runAndroidChat(page, config, root, ctx);
};
