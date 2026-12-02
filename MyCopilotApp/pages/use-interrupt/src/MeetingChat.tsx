// ADDED: the page's App.tsx imports ./src/MeetingChat, which the page never gives (no agent and no
// MeetingChat on this page). Stand-in: the page's Approve / Cancel example next to the rendered chat,
// on the Frontend Tools page's ADK agent (backend/agent_server.py, /use-interrupt). The page itself says
// to use useHumanInTheLoop on this framework (FINDINGS.md #3).
import { View } from "react-native";
import { CopilotChat } from "@copilotkit/react-native/components";
import { ApprovalPanel } from "./ApprovalPanel";

export function MeetingChat() {
  return (
    <View style={{ flex: 1, paddingTop: 32 }}>
      <ApprovalPanel />
      <CopilotChat />
    </View>
  );
}
