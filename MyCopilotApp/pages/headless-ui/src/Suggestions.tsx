// The page's useConfigureSuggestions snippet ("Configure them once, anywhere under the provider").
// ADDED: the component and import around it.
import { useConfigureSuggestions } from "@copilotkit/react-native/headless";

export function Suggestions() {
  useConfigureSuggestions({
    suggestions: [
      { title: "Plan my day", message: "Plan my day around my calendar." },
      { title: "What's due?", message: "Which tasks are due this week?" },
    ],
  });
  return null;
}
