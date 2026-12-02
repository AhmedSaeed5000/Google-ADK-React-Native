import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";

// See the quickstart for emulator and device hosts.
const runtimeUrl = "http://10.0.2.2:8771/api/copilotkit"; // CHANGED: emulator host 10.0.2.2 and harness port (doc: localhost:8200; "See the quickstart for emulator and device hosts")

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <CopilotChat
        agentName="default"
        headerTitle="Assistant"
        placeholder="Ask me anything..."
        emptyStateTitle="How can I help?"
        initialMessages={["What can you do?", "Summarize my tasks"]}
      />
    </CopilotKitProvider>
  );
}
