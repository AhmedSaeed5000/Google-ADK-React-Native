# Autorecorder (React Native)

Films one clip per working doc page: the docs page and the page's code in Chromium, then the demo on
the Android emulator. The demo window is the device mirror (`actions/android-mirror.ts`, port 8779): a
local page that shows the emulator screen live. Every tap, prompt and key goes to the device over adb
(`actions/android.actions.ts`, helpers in `actions/adb.ts`); the cursor glides to the same spot on the
mirror so the clip reads like someone using the emulator window. Nothing is drawn over the app.

`core/` is generated from the shared recorder (never edit it here). Porting to another framework:
[.qa/recorder/ADAPT.md](../.qa/recorder/ADAPT.md).

## Run

Servers and emulator first (`bash ../start-all.sh`, the APK installed with `bash ../tools/build-apk.sh`).

```bash
cd autorecorder
npm install
npx playwright install chromium

npm run doctor                    # is the configuration sane?
npm run record -- --list          # pages and their order
npm run record -- --pages=<id>    # film pages (starts the device mirror itself)
npm run mirror                    # the device mirror alone (http://localhost:8779/?page=<id>)
npm run probe -- <id>...          # Android probe: no clip, result.json + screenshots per page
```

Clips land in `videos/` as `ADK-rn-<NN>-<name>.webm` (gitignored; CI uploads them as run artifacts).

## Per-page steps

`../tools/probe-prompts.json`, read on every take and probe: `prompt`, the send button's label (`tap`,
`Send` or `↑`), optional `before` / `then` steps (`waitfor`, `tap`, `wait`, `swipe`, `hideKeyboard`,
`revealInput`), `input` (`first` / `last` text field), `hideKeyboardBeforeSend`, and `expect` (a text
that must be on screen at the end).

A take or probe fails on: a red box, the app process dying, no new text after the prompt, or a missing
`expect` text. One emulator runs one page at a time (a lock dir under `<repo>/out/`).

## Probe output

`videos/probe/<page>/`: `result.json` (checks, screen texts, errors), `final.png`, `ui.xml` (final view
tree), `pre-send.png` / `post-send.png` with their node lists, `logcat.txt`; plus `videos/probe/summary.md`.
