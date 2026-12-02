# ADDED: State Streaming, HITL, Programmatic Control and Sub-agents import
# `from agents.shared_chat import get_model, stop_on_terminal_text`, but no React Native page shows this
# module (State Streaming only links "the canonical stop_on_terminal_text implementation" on GitHub).
# Minimal stand-in: stop_on_terminal_text is the callback the Frontend Tools / Agent Read-Only Context
# pages define in full; get_model returns the harness model.
from google.adk.agents.callback_context import CallbackContext
from google.adk.models.lite_llm import LiteLlm  # CHANGED: no Google key; runs on OpenAI gpt-6-luna via LiteLlm
from google.adk.models.llm_response import LlmResponse


def stop_on_terminal_text(
    callback_context: CallbackContext, llm_response: LlmResponse
) -> None:
    content = llm_response.content
    if llm_response.partial or not content or content.role != "model":
        return
    finish_reason = llm_response.finish_reason
    if getattr(finish_reason, "name", finish_reason) != "STOP":
        return
    parts = content.parts or []
    if not any(part.text for part in parts) or any(part.function_call for part in parts):
        return
    # ADK's invocation context is private; tolerate SDK changes.
    invocation = getattr(callback_context, "_invocation_context", None)
    if invocation is not None:
        try:
            invocation.end_invocation = True
        except AttributeError:
            pass


def get_model(model: str = "gemini-3.1-flash-lite"):  # ADDED
    return LiteLlm(model="openai/gpt-6-luna")  # CHANGED: no Google key; runs on OpenAI gpt-6-luna via LiteLlm (the pages use Gemini models)
