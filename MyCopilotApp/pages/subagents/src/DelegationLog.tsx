// ADDED: the Sub-agents page has no React Native frontend at all ("On the frontend, the delegation log
// is a reactive render of the delegations slot", then no code). Stand-in built from the Shared State
// page's useAgent pattern, so the agent can run at all (FINDINGS.md).
import { ScrollView, Text, View } from "react-native";
import { useAgent, UseAgentUpdate } from "@copilotkit/react-native/headless";

type Delegation = { id: string; sub_agent: string; task: string; status: string; result: string };

export function DelegationLog() {
  const { agent } = useAgent({
    agentId: "default",
    updates: [UseAgentUpdate.OnStateChanged, UseAgentUpdate.OnRunStatusChanged],
  });
  const delegations = ((agent.state ?? {}) as { delegations?: Delegation[] }).delegations ?? [];
  return (
    <ScrollView style={{ maxHeight: 260, padding: 12 }}>
      <Text style={{ fontWeight: "600" }}>Delegations ({delegations.length})</Text>
      {delegations.map((d) => (
        <View key={d.id} style={{ paddingVertical: 4 }}>
          <Text>{d.sub_agent}: {d.status}</Text>
          <Text numberOfLines={2} style={{ color: "#57575b" }}>{d.result}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
