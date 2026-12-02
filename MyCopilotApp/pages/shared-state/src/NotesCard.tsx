import { Text, View } from "react-native";
import { Button } from "react-native"; // the page's second snippet
import { useAgent, UseAgentUpdate } from "@copilotkit/react-native/headless";

type NotesState = {
  notes?: string[];
  preferences?: { tone?: string };
};

export function NotesCard() {
  const { agent } = useAgent({
    agentId: "default",
    updates: [UseAgentUpdate.OnStateChanged],
  });
  const state = (agent.state ?? {}) as NotesState;

  return (
    <View style={{ padding: 16, gap: 4 }}>
      {(state.notes ?? []).map((note) => (
        <Text key={note}>• {note}</Text>
      ))}
      {/* the page's snippet: "In NotesCard, below the list" */}
      <Button
        title="Prefer short answers"
        onPress={() =>
          agent.setState({
            ...state,
            preferences: { ...state.preferences, tone: "concise" },
          })
        }
      />
    </View>
  );
}
