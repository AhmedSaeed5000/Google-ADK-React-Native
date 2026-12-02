// ADDED: this page gives no App.tsx; the card renders in the rendered chat ("Where the card renders").
// Provider set up as in the quickstart (CopilotKitProvider from /headless, runtimeUrl).
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { Approval } from "./src/Approval";
import { CopilotChat } from "@copilotkit/react-native/components";

const runtimeUrl = "http://10.0.2.2:8772/human-in-the-loop/api/copilotkit"; // CHANGED: harness runtime for this page (emulator host 10.0.2.2)

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1, paddingTop: 32 }}>
        <Approval />
        <CopilotChat />
      </View>
    </CopilotKitProvider>
  );
}
