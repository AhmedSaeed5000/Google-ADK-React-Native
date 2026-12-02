// ADDED: this page gives no App.tsx. Its only frontend code, src/YourComponent.tsx (verbatim), is React web
// code ("use client", @copilotkit/react-core/v2, a <>...</> fragment): @copilotkit/react-core is not part of
// a React Native app, so Metro cannot bundle it and this screen does not import it. The screen runs the
// page's ADK agent (backend/c_agent_app_context.py, /agent-app-context) in the rendered chat, with no
// context registered. Status: N/A, not in the team's status document (awaiting owner).
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";

const runtimeUrl = "http://10.0.2.2:8772/agent-app-context/api/copilotkit"; // CHANGED: harness runtime for this page (emulator host 10.0.2.2)

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1, paddingTop: 32 }}>
        <CopilotChat />
      </View>
    </CopilotKitProvider>
  );
}
