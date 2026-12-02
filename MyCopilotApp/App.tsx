// ADDED: harness router (no doc page has one). The doc's index.js imports ./App; each doc page's own
// App.tsx lives in pages/<id>/App.tsx, verbatim. The recorder opens a page with the deep link
// copilotqa://page/<id> (adb shell am start -d ...); the app restarts per page, so state never leaks.
// Pages are required lazily, so a page whose doc code throws on import breaks only its own screen.
import { useEffect, useState, type ComponentType } from "react";
import { Linking, Text, View } from "react-native";
import { PAGE_APPS } from "./pages";

function pageFrom(url: string | null | undefined): string {
  const m = /^copilotqa:\/\/page\/([\w-]+)/.exec(url ?? "");
  return m ? m[1] : "quickstart";
}

export default function App() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    Linking.getInitialURL().then((u) => setId(pageFrom(u)));
    const sub = Linking.addEventListener("url", ({ url }) => setId(pageFrom(url)));
    return () => sub.remove();
  }, []);
  if (!id) return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  const load = PAGE_APPS[id];
  if (!load) return <Text style={{ padding: 24 }}>No page {id}</Text>;
  const Page: ComponentType = load();
  return <Page key={id} />;
}
