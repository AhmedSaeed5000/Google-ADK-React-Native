# Doc: generative-ui/tool-rendering (react-native/google-adk), "The backend tool definition"
# (src/agents/tool_rendering_common.py), verbatim.
from __future__ import annotations

from random import choice, randint

from google.adk.tools import ToolContext


def get_weather(tool_context: ToolContext, location: str) -> dict:
    """Get the current weather for a given location."""
    return {
        "city": location,
        "temperature": 68,
        "humidity": 55,
        "wind_speed": 10,
        "conditions": "Sunny",
    }


# ADDED: the page gives the tool only ("The matching backend must expose a tool named get_weather"),
# never the agent that exposes it. Minimal LlmAgent with that tool, built like the Frontend Tools
# page's agent (AGUIToolset, stop_on_terminal_text).
from ag_ui_adk import AGUIToolset  # ADDED
from google.adk.agents import LlmAgent  # ADDED

from agents.shared_chat import get_model, stop_on_terminal_text  # ADDED

tool_rendering_agent = LlmAgent(  # ADDED
    name="assistant",
    model=get_model(),
    instruction="Help the user. Use get_weather when the user asks about the weather.",  # ADDED
    tools=[get_weather, AGUIToolset()],
    after_model_callback=stop_on_terminal_text,
)
