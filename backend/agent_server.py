# ADDED: one agent server for every guide page that shows an ADK agent. No React Native page shows how to
# serve its agent; each page's LlmAgent is wrapped in ADKAgent and mounted with add_adk_fastapi_endpoint,
# as State Streaming's "Pass the mapping to ADKAgent" (src/agent_server.py) and Readables' agent.py do, at
# /<page-id>. The per-page Copilot Runtime (MyCopilotApp/runtime/pages-server.ts, 8772) reaches it with
# an HttpAgent. Port 8773 (harness port); health: FastAPI's /docs.
import importlib
import logging

from ag_ui_adk import ADKAgent, add_adk_fastapi_endpoint
from fastapi import FastAPI

from c_shared_state_streaming import SHARED_STATE_STREAMING_PREDICT_STATE, shared_state_streaming_agent

log = logging.getLogger("agent_server")
app = FastAPI()


def _wrap(agent, **extra) -> ADKAgent:  # ADDED: the ADKAgent options State Streaming's server uses
    return ADKAgent(
        adk_agent=agent,
        user_id="demo_user",
        session_timeout_seconds=3600,
        use_in_memory_services=True,
        **extra,
    )


def _mount(path: str, module: str, attr: str) -> None:
    """Mount a page's agent. A page whose published agent does not import (a NameError in the doc's
    block) gets no endpoint: its runtime call fails, as it does for a reader (FINDINGS.md)."""
    try:
        agent = getattr(importlib.import_module(module), attr)
    except Exception as exc:  # noqa: BLE001
        log.warning("%s: the page's agent does not load (%s: %s); not mounted", path, type(exc).__name__, exc)
        return
    add_adk_fastapi_endpoint(app, _wrap(agent), path=path)


_mount("/frontend-tools", "a_frontend_tools", "agent")
_mount("/tool-based", "b_tool_based", "agent")
_mount("/tool-rendering", "b_tool_rendering", "tool_rendering_agent")
# State Rendering and Shared State give the same incomplete block (c_shared_state.py, NameError).
_mount("/state-rendering", "c_shared_state", "shared_state_read_write_agent")
_mount("/shared-state", "c_shared_state", "shared_state_read_write_agent")
# Doc (streaming): "Pass it as predict_state, and turn on streaming_function_call_arguments"
add_adk_fastapi_endpoint(
    app,
    _wrap(
        shared_state_streaming_agent,
        predict_state=SHARED_STATE_STREAMING_PREDICT_STATE,
        streaming_function_call_arguments=True,
    ),
    path="/state-streaming",
)
_mount("/agent-readonly", "c_readonly", "agent")
_mount("/human-in-the-loop", "c_hitl", "hitl_in_chat_agent")
# Pausing the Agent for Input shows no agent; the Frontend Tools page's agent stands in.
_mount("/use-interrupt", "a_frontend_tools", "agent")
_mount("/subagents", "c_subagents", "subagents_root_agent")
_mount("/programmatic-control", "a_programmatic_control", "hitl_in_chat_agent")
# Readables (agent-app-context): the page's own ADKAgent (adk_agent in its agent.py), mounted as is.
try:
    from c_agent_app_context import adk_agent as _app_context_adk_agent

    add_adk_fastapi_endpoint(app, _app_context_adk_agent, path="/agent-app-context")
except Exception as exc:  # noqa: BLE001
    log.warning("/agent-app-context: the page's agent does not load (%s)", exc)
