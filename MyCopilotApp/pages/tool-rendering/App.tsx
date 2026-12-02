// ADDED: this page gives no App.tsx; it registers the page's renderers next to the rendered chat ("Where the cards render").
// Provider set up as in the quickstart (CopilotKitProvider from /headless, runtimeUrl).
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { Cards } from "./src/Cards";
import { CopilotChat } from "@copilotkit/react-native/components";

const runtimeUrl = "http://10.0.2.2:8772/tool-rendering/api/copilotkit"; // CHANGED: harness runtime for this page (emulator host 10.0.2.2)

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1, paddingTop: 32 }}>
        <Cards />
        <CopilotChat />
      </View>
    </CopilotKitProvider>
  );
}
