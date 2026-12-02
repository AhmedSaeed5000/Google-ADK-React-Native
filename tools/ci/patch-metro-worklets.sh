#!/usr/bin/env bash
# CI only, before Metro starts. react-native-streamdown's installation guide (linked from the Prebuilt
# Components and Markdown pages), Bundle Mode step 3 "Patch Metro for synchronous worklet indexing
# (recommended)": Bundle Mode writes .worklets/<id>.js on the fly, Metro's file map hasn't indexed them
# yet, so getOrComputeSha1 throws "Failed to get the SHA-1" and the bundle is HTTP 500. This makes Metro
# hash such a file from disk instead of throwing. CI checkout's node_modules only; app source untouched.
set -euo pipefail
cd "$(dirname "$0")/../.."
F=MyCopilotApp/node_modules/metro/src/node-haste/DependencyGraph.js
# Worklet modules from an earlier run (the node_modules cache) may come from another Babel config: start clean.
rm -rf MyCopilotApp/node_modules/react-native-worklets/.worklets
mkdir -p MyCopilotApp/node_modules/react-native-worklets/.worklets
node - "$F" <<'JS'
const fs = require("fs"); const f = process.argv[2];
let s = fs.readFileSync(f, "utf8");
if (s.includes("worklets sha1 from disk")) { console.log("metro patch: already applied"); process.exit(0); }
const a = "const result = await this._fileSystem.getOrComputeSha1(mixedPath);\n    if (!result || !result.sha1) {";
if (!s.includes(a)) { console.log("::warning::metro patch: pattern not found (Metro changed); not patched"); process.exit(0); }
s = s.replace(a, `const result = await this._fileSystem.getOrComputeSha1(mixedPath);
    // worklets sha1 from disk: a Bundle Mode .worklets/ file Metro has not indexed yet.
    if ((!result || !result.sha1) && require("fs").existsSync(mixedPath)) {
      const content = require("fs").readFileSync(mixedPath);
      return { sha1: require("crypto").createHash("sha1").update(content).digest("hex"), content };
    }
    if (!result || !result.sha1) {`);
fs.writeFileSync(f, s); console.log("metro patch: applied to " + f);
JS
