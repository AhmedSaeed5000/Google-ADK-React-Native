// ADDED: this page gives no App.tsx; it loads the page's webmcp.ts (the core with the WebMCP tool) and
// shows whether document.modelContext exists on the device (the page: a no-op on React Native).
import { Text, View } from "react-native";
import { copilotkit } from "./src/webmcp";

export default function App() {
  const hasModelContext = typeof (globalThis as any).document?.modelContext !== "undefined";
  return (
    <View style={{ flex: 1, paddingTop: 48, paddingHorizontal: 16, gap: 8 }}>
      <Text>WebMCP core created: {copilotkit ? "yes" : "no"}</Text>
      <Text>document.modelContext available: {hasModelContext ? "yes" : "no"}</Text>
    </View>
  );
}
