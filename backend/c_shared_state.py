# Doc: generative-ui/state-rendering and shared-state (react-native/google-adk), step "Add AGUIToolset()
# to your agent" (shared_state_read_write_agent.py), verbatim. Both pages give only this block:
# `set_notes`, `_INSTRUCTION` and `_inject_preferences` are never defined ("See
# src/agents/shared_state_read_write_agent.py", a file no page shows), so importing it fails with
# NameError (FINDINGS.md #1, #2). Kept as published; agent_server.py mounts nothing for these pages.
from ag_ui_adk import AGUIToolset  # ADDED: import the block leaves out
from google.adk.agents import LlmAgent  # ADDED: import the block leaves out

from agents.shared_chat import get_model, stop_on_terminal_text  # ADDED: as the State Streaming page imports them

shared_state_read_write_agent = LlmAgent(
    name="SharedStateReadWriteAgent",
    model=get_model(),
    instruction=_INSTRUCTION,
    tools=[set_notes, AGUIToolset()],
    before_model_callback=_inject_preferences,
    after_model_callback=stop_on_terminal_text,
)
