import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

export default function Index() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 22 }}>Golf Putting App</Text>

      <Pressable
        onPress={() => router.push("/log-putt")}
        style={{
          marginTop: 20,
          padding: 12,
          backgroundColor: "black",
          borderRadius: 8,
        }}
      >
        <Text style={{ color: "white" }}>Log Putt</Text>
      </Pressable>
    </View>
  );
}