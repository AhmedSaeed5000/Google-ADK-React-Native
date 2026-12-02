// The Android counterpart of .qa/tools/probe.mts (that one drives a browser page). Runs each page through
// the same steps as a take (autorecorder/actions/android.actions.ts: deep link, prompt from
// tools/probe-prompts.json, send, settle, follow-up steps), with no browser, no cursor and no video.
//
// Usage (emulator running, app installed, servers up), from autorecorder/:
//   npx tsx ../tools/probe-android.mts <page-id>... [--all] [--repeat N] [--retry-fail N]
// Output, in the same shape as probe.mts (so .qa/tools/probe_summary.py reads it):
//   autorecorder/videos/probe/<page>/result.json {id, ok, secs, checks, reply, errorsOnScreen, error, ...},
//   final.png (device screenshot), ui.xml (final view tree), pre-send.png / post-send.png (+ .nodes.json), logcat.txt; autorecorder/videos/probe/summary.json + summary.md.
// One emulator runs one page at a time (a device lock, shared with the recorder).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, SKIP_RECORDING } from '../autorecorder/config/pages.config';
import { runAndroidChat } from '../autorecorder/actions/android.actions';
import { deviceOnline, dump, logcat, screencap, SERIAL } from '../autorecorder/actions/adb';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'autorecorder', 'videos', 'probe');
const argv = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const valued = new Set(['repeat', 'retry-fail', 'parallel', 'wait']);
const ids = argv.filter((a, i) => !a.startsWith('--') && !valued.has(argv[i - 1]?.replace(/^--/, '') ?? ''));
const REPEAT = Math.max(1, Number(opt('repeat', '1')));
const RETRY_FAIL = Math.max(0, Number(opt('retry-fail', '0')));
const pages = argv.includes('--all') ? PAGES.filter((p) => !SKIP_RECORDING[p.id]) : PAGES.filter((p) => ids.includes(p.id));

type Run = { id: string; ok: boolean; secs: number; checks: { label: string; expect: string; observed: string | null; ok: boolean }[];
  reply: string; errorsOnScreen: string[]; consoleErrors: string[]; failedRequests: string[]; warnings: string[]; error?: string; screenTexts?: string[] };

async function probeOnce(p: (typeof PAGES)[number]): Promise<Run> {
  const dir = path.join(OUT, p.id);
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  process.env.PROBE_SHOT_DIR = dir; // pre-send / post-send screenshots (android.actions.ts)
  const warnings: string[] = [];
  const failures: string[] = [];
  const ctx = { warn: (m: string) => warnings.push(m), fail: (m: string) => failures.push(m), timeouts: {} as any };
  const run: Run = { id: p.id, ok: false, secs: 0, checks: [], reply: '', errorsOnScreen: [], consoleErrors: [], failedRequests: [], warnings };
  try {
    const o = await runAndroidChat(null, p, ROOT, ctx);
    run.reply = o.fresh.join('\n').slice(0, 2000);
    run.errorsOnScreen = o.redbox;
    run.screenTexts = o.texts.slice(0, 80);
    run.checks = [
      { label: 'app-alive', expect: 'app process still running', observed: String(o.alive), ok: o.alive },
      { label: 'no-redbox', expect: 'no red box on screen', observed: o.redbox[0] ?? null, ok: o.redbox.length === 0 },
      ...(o.sent ? [{ label: 'reply', expect: 'new text on screen after the prompt', observed: o.fresh.join(' | ').slice(0, 300) || null, ok: o.fresh.length > 0 }] : []),
    ];
  } catch (e) {
    failures.push(`probe step failed: ${e instanceof Error ? e.message : String(e)}`.slice(0, 500));
  }
  try { fs.writeFileSync(path.join(dir, 'final.png'), screencap()); } catch {}
  try { fs.writeFileSync(path.join(dir, 'ui.xml'), dump().xml); } catch {}
  try {
    const log = logcat();
    fs.writeFileSync(path.join(dir, 'logcat.txt'), log);
    run.consoleErrors = log.split('\n').filter((l) => /\bE\/ReactNativeJS|FATAL|TypeError|ReferenceError|Unhandled/.test(l)).slice(0, 40);
  } catch {}
  run.secs = Math.round((Date.now() - t0) / 100) / 10;
  if (failures.length) run.error = failures.join('; ');
  run.ok = !failures.length;
  fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(run, null, 1));
  return run;
}

if (!pages.length) { console.error('nothing to probe (page ids or --all)'); process.exit(2); }
if (!deviceOnline()) { console.error(`no device ${SERIAL}`); process.exit(3); }
fs.mkdirSync(OUT, { recursive: true });
console.log(`probe-android: ${pages.length} page(s), one at a time, device ${SERIAL}`);
const summary: { at: string; pages: { id: string; runs: Run[]; result: string }[] } = { at: new Date().toISOString(), pages: [] };
for (const p of pages) {
  const runs: Run[] = [];
  for (let i = 0; i < REPEAT; i++) runs.push(await probeOnce(p));
  for (let i = 0; i < RETRY_FAIL && !runs[runs.length - 1].ok; i++) {
    fs.renameSync(path.join(OUT, p.id, 'result.json'), path.join(OUT, p.id, `result.${runs.length}.json`));
    runs.push(await probeOnce(p));
  }
  const ok = runs.filter((r) => r.ok).length;
  const result = ok === runs.length ? 'pass' : ok === 0 ? 'fail' : 'flaky';
  summary.pages.push({ id: p.id, runs, result });
  console.log(`${result.padEnd(6)} ${String(runs.map((r) => r.secs).join(' ')).padEnd(12)} ${p.id.padEnd(24)} [${runs.map((r) => (r.ok ? 'ok' : 'x')).join(' ')}] ${(runs.find((r) => !r.ok)?.error ?? '').slice(0, 140)}`);
  fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
}
const md = ['| page | result | runs | first problem |', '|---|---|---|---|',
  ...summary.pages.map((p) => `| ${p.id} | ${p.result} | ${p.runs.map((r) => (r.ok ? 'ok' : 'x')).join(' ')} | ${String(p.runs.find((r) => !r.ok)?.error ?? '').replace(/\|/g, '/').slice(0, 160)} |`)];
fs.writeFileSync(path.join(OUT, 'summary.md'), md.join('\n') + '\n');
process.exit(summary.pages.every((p) => p.result === 'pass') ? 0 : 1);
