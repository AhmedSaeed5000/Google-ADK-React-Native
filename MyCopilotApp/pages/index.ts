// ADDED: harness page table, id -> the page's own App (verbatim from the doc, or a marked stand-in),
// required lazily so a page whose code throws on import breaks only its own screen.
import type { ComponentType } from "react";

export const PAGE_APPS: Record<string, () => ComponentType> = {
  "quickstart": () => require("./quickstart/App").default,
  "prebuilt-components": () => require("./prebuilt-components/App").default,
  "markdown": () => require("./markdown/App").default,
  "headless-ui": () => require("./headless-ui/App").default,
  "multimodal": () => require("./multimodal/App").default,
  "frontend-tools": () => require("./frontend-tools/App").default,
  "tool-based": () => require("./tool-based/App").default,
  "tool-rendering": () => require("./tool-rendering/App").default,
  "state-rendering": () => require("./state-rendering/App").default,
  "shared-state": () => require("./shared-state/App").default,
  "rendering-in-app": () => require("./rendering-in-app/App").default,
  "state-streaming": () => require("./state-streaming/App").default,
  "agent-readonly": () => require("./agent-readonly/App").default,
  "human-in-the-loop": () => require("./human-in-the-loop/App").default,
  "use-interrupt": () => require("./use-interrupt/App").default,
  "governed-actions": () => require("./governed-actions/App").default,
  "webmcp": () => require("./webmcp/App").default,
  "agent-app-context": () => require("./agent-app-context/App").default,
  "subagents": () => require("./subagents/App").default,
  "programmatic-control": () => require("./programmatic-control/App").default,
};
