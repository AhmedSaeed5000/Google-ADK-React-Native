import { useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";
import { CopilotChat, useCopilotChatContext, type NativeFileInput } from "@copilotkit/react-native"; // CHANGED: + NativeFileInput (the callout's type)

// The page's callout for expo-file-system 19 and later, verbatim:
import * as FileSystem from "expo-file-system/legacy";

const attachments = {
  enabled: true,
  onUpload: async (file: NativeFileInput) => ({
    type: "data" as const,
    value: await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.Base64,
    }),
    mimeType: file.mimeType,
  }),
};

function Composer() {
  const { attachments, openPicker, removeAttachment, submitMessage, isRunning } =
    useCopilotChatContext();
  const [text, setText] = useState("");

  return (
    <View style={{ padding: 8, gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {attachments.map((attachment) => (
          <Pressable key={attachment.id} onPress={() => removeAttachment(attachment.id)}>
            {attachment.type === "image" && attachment.source.type === "data" ? (
              <Image
                source={{ uri: `data:${attachment.source.mimeType};base64,${attachment.source.value}` }}
                style={{ width: 48, height: 48, borderRadius: 8 }}
              />
            ) : (
              <Text>{attachment.status === "uploading" ? "Uploading..." : attachment.filename}</Text>
            )}
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Pressable onPress={openPicker}>
          <Text>Attach</Text>
        </Pressable>
        <TextInput
          style={{ flex: 1, borderWidth: 1, borderRadius: 8, padding: 8 }}
          value={text}
          onChangeText={setText}
          placeholder="Type a message..."
        />
        <Pressable
          disabled={isRunning}
          onPress={() => {
            void submitMessage(text);
            setText("");
          }}
        >
          <Text>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ADDED: a minimal message list ("Your message list goes here"), as in the Prebuilt Components popup sample.
function MessageList() {
  const { messages } = useCopilotChatContext();
  return (
    <View style={{ flex: 1, padding: 8 }}>
      {messages
        .filter((m) => m.role === "assistant" && typeof m.content === "string" && m.content)
        .map((m) => (
          <Text key={m.id} style={{ padding: 8 }}>{String(m.content)}</Text>
        ))}
    </View>
  );
}

export function ChatScreen() {
  return (
    // CHANGED: attachments = the callout's object ("Pass this object as the attachments prop in the samples
    // below"): expo-file-system is 19+ here.
    <CopilotChat agentId="default" attachments={attachments}>
      {/* Your message list goes here. */}
      {/* ADDED: the page leaves the list to the reader; minimal list from useCopilotChatContext */}
      <MessageList />
      <Composer />
    </CopilotChat>
  );
}
