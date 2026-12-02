# Findings: CopilotKit docs, Google ADK + React Native

Open doc defects for https://docs.copilotkit.ai/react-native/google-adk. Statuses and results come from the team's status document ("React Native Guides", Google ADK); this harness was not probed. Entries quote that document's reason and the doc text.

Stack: `@copilotkit/react-native` 1.90.2, `@copilotkit/runtime` 1.90.2, `@copilotkit/core` 1.90.2, `@ag-ui/client` 1.0.5, React Native 0.88.1 (React Native CLI), React 19.3.0, Expo 58.0.26 (Expo modules), `react-native-streamdown` 0.3.0, `react-native-worklets` 0.14.0, `@babel/core` 7.29.13 (pinned, see #11), `zod` 3.25.76 · backend: `google-adk` 2.15.1, `ag-ui-adk` 0.15.1, `ag-ui-protocol` 1.0.0, `google-genai` 2.34.0, `litellm` 1.112.0 (agents on OpenAI `gpt-6-luna`, no Google key), `fastapi` 0.165.0, `uvicorn` 0.55.0 · Python 3.14.10 (uv), Node 24.21.0, npm 11.19.0 · Android emulator (x86_64) · Microsoft Windows 11 Pro · docs snapshot 2026-12-02.

## Dev blockers

### [State Rendering](https://docs.copilotkit.ai/react-native/google-adk/generative-ui/state-rendering)

**#1** The agent definition is insufficient. The page's only backend code is the `shared_state_read_write_agent = LlmAgent(...)` call; `set_notes`, `_INSTRUCTION`, `_inject_preferences` and `get_model` are never defined ("See `src/agents/shared_state_read_write_agent.py`", a file no page shows), and nothing writes the `status` / `draft` / `completed` / `total` keys that `ResearchProgress` reads from the `researcher` agent.
- **Doc:** `instruction=_INSTRUCTION, tools=[set_notes, AGUIToolset()], before_model_callback=_inject_preferences`
- **Result (status document):** "Agent definition is insufficient. The update progress tool as well as the system prompt for the agent is missing". In the harness the block fails on import (`NameError: name '_INSTRUCTION' is not defined`), so the page's agent cannot be served.

### [Shared State](https://docs.copilotkit.ai/react-native/google-adk/shared-state)

**#2** The agent definition is incomplete: the same `shared_state_read_write_agent` block as State Rendering, with `set_notes`, `_INSTRUCTION` and `_inject_preferences` never given.
- **Doc:** `tools=[set_notes, AGUIToolset()]` · "See `src/agents/shared_state_read_write_agent.py` for the bidirectional pattern"
- **Result (status document):** "Agent definition is incomplete. The set_notes tool as well as the system prompt for the agent is missing". The block fails on import (`NameError`), so `NotesCard` never gets notes.

### [Pausing the Agent for Input](https://docs.copilotkit.ai/react-native/google-adk/human-in-the-loop/useInterrupt)

**#3** `useInterrupt` needs an agent that emits an AG-UI interrupt or an `on_interrupt` custom event; the ADK agent emits neither, and the page gives no ADK backend for it (its callout names the Built-in Agent: "On the Built-in Agent, interrupts are temporarily unavailable"). Its `App.tsx` imports `./src/MeetingChat`, which the page never shows.
- **Result (status document):** "Not supported since the agent does not emit on_interrupt AGUI event".

### [Governed Action Approval UI](https://docs.copilotkit.ai/react-native/google-adk/human-in-the-loop/governed-actions)

**#4** The interrupt path's only backend is a LangGraph Python tool (`agent.py`: `langchain_core.tools`, `langgraph.types.interrupt`), not ADK.
- **Doc:** `from langgraph.types import interrupt` · `response = interrupt({"action": action})`
- **Result (status document):** "Langgraph Python snippet instead of ADK for agent.py".

### [WebMCP](https://docs.copilotkit.ai/react-native/google-adk/webmcp)

**#5** The page's feature does nothing on React Native: "React Native does not expose `document.modelContext`, so WebMCP registration is a no-op there." Its only code (`webmcp.ts`) is browser code, and `searchOrders` is never defined.
- **Result (status document):** "Not Supported".

### [Sub-agents](https://docs.copilotkit.ai/react-native/google-adk/multi-agent/subagents)

**#6** The page gives the ADK supervisor (`subagents_agent.py`) but no React Native code for the delegation log the page describes.
- **Result (status document):** "Demo does not contain react native snippets to implement functionality".

## Minor notes

- **#7** Quickstart: works, but `server.ts` configures CopilotKit's built-in agent (`new BuiltInAgent(...)`), never an ADK agent (status document). No page shows how to serve an ADK agent or register it in the runtime; the harness serves the pages' agents with `ADKAgent` + `add_adk_fastapi_endpoint` (`backend/agent_server.py`) and reaches them with `HttpAgent` (`MyCopilotApp/runtime/pages-server.ts`, `ADDED:`).
- **#8** Render agent state in your app: works, but the agent does not respond according to the state attributes set (status document).
- **#9** Tool Call Rendering gives the `get_weather` tool but no agent that exposes it; State Streaming, HITL Overview, Programmatic Control and Sub-agents import `agents.shared_chat` (`get_model`, `stop_on_terminal_text`), which no page shows. The harness adds both (`backend/b_tool_rendering.py`, `backend/agents/shared_chat.py`, `ADDED:`).
- **#10** Guide pages set `runtimeUrl = "http://localhost:8200/api/copilotkit"`; on the Android emulator `localhost` is the device (the comment points to the quickstart's `10.0.2.2`).
- **#11** Prebuilt Components / Markdown: `react-native-streamdown` needs `react-native-worklets` Bundle Mode (Babel plugin, Metro config, a Metro patch), only described in that library's own guide. The app keeps the reference harness's Babel pin (7.29.13 / 7.29.14).
