# Doc: agent-app-context ("Readables", react-native/google-adk), step "Or read it inside a tool" (tools.py),
# verbatim. Not wired to an agent: the page shows no agent that uses it.
from ag_ui_adk import CONTEXT_STATE_KEY
from google.adk.tools import ToolContext

def find_colleague(tool_context: ToolContext, name: str) -> dict:
    """Look up one colleague among the ones the page sent."""
    entries = tool_context.state.get(CONTEXT_STATE_KEY) or [] # [!code highlight]
    # ... read the entry whose `description` matches the one you registered
    return {"found": False}
