# Google ADK + React Native: CopilotKit docs QA harness

QA harness for https://docs.copilotkit.ai/react-native/google-adk. Every reachable doc page is a screen in a real React Native app (Android), with the doc's snippets pasted **verbatim**; every page that works as documented gets a clip of a reader following it. Defects are listed in [FINDINGS.md](FINDINGS.md). The only allowed edits are marked `CHANGED:` or `ADDED:`. Statuses come from the team's status document (no probing).

## Layout

```
MyCopilotApp/   the app from the quickstart's `npx @react-native-community/cli init MyCopilotApp`
  index.js, server.ts         the quickstart, verbatim (server.ts = the quickstart's Copilot Runtime, 8771)
  App.tsx, pages/index.ts     harness router: copilotqa://page/<id> opens pages/<id>/App.tsx
  pages/<id>/                 one folder per doc page (its App.tsx and src/ files)
  runtime/pages-server.ts     page runtimes (8772): each guide page's ADK agent as `default` (HttpAgent)
backend/        the guide pages' ADK agents (google-adk + ag-ui-adk, on OpenAI via LiteLlm: no Google key),
                served by agent_server.py (ADKAgent + add_adk_fastapi_endpoint) on 8773 (health /docs)
autorecorder/   clip recorder: doc + code in Chromium, demo on the emulator (actions/android.actions.ts)
tools/          probe-android.mts + probe-prompts.json (Android probe), build-apk.sh, ci/*.sh
doc-snapshot/   docs snapshot used by the drift check
assignment.json per-page status, findings and clip links
start-all.sh    starts every server on the harness ports (never 3000 / 8000)
```

## Run

1. Keys: `backend/.env` and `MyCopilotApp/.env` with `OPENAI_API_KEY=...` (see `.env.example`).
2. `cd MyCopilotApp && npm install`, `cd backend && uv sync`, `cd autorecorder && npm install`.
3. Start an Android emulator (x86_64), then `bash tools/build-apk.sh` (builds and installs the debug APK, app id `com.mycopilotapp.adk`). On Windows both the SDK path and the build mirror must be short and space-free, e.g. `ANDROID_HOME='C:\Android\Sdk' QA_BUILD_DIR=/c/rsa bash tools/build-apk.sh`.
4. `bash start-all.sh` (Metro 8770, runtimes 8771/8772, ADK agents 8773; it boots the emulator and installs the APK unless `NO_EMU=1`).
5. Open a page: `adb shell am start -a android.intent.action.VIEW -d copilotqa://page/<id> com.mycopilotapp.adk`.
6. Film a ✅ page: `cd autorecorder && npm run record -- --pages=<id>` (starts the device mirror on 8779).

Local Metro bundle: if it fails with `Failed to get the SHA-1 for ... react-native-worklets/.worklets/...`, run `bash tools/ci/patch-metro-worklets.sh` and bundle with `--reset-cache` (Metro's transform cache is shared with other harnesses on the same machine).
