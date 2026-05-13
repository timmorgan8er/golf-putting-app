import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

const STORAGE_KEY = "puttData";

export default function LogPutt() {
  const [hole, setHole] = useState(null);
  const [pin, setPin] = useState(null);
  const [ball, setBall] = useState(null);

  const [breakPercent, setBreakPercent] = useState(null);
  const [breakDir, setBreakDir] = useState(null);

  const [saved, setSaved] = useState([]);
  const [suggestion, setSuggestion] = useState(null);

  // Undo stack
  const [history, setHistory] = useState([]);

  // ---------------- LOAD ----------------
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = data ? JSON.parse(data) : [];
      setSaved(parsed);
    } catch (e) {
      console.log(e);
    }
  };

  // ---------------- SAVE ----------------
  const savePutt = async () => {
    if (
      hole == null ||
      pin == null ||
      ball == null ||
      breakPercent == null ||
      breakDir == null
    ) {
      Alert.alert("Missing Data", "Fill all fields first");
      return;
    }

    const newEntry = {
      hole,
      pin,
      ball,
      actual: `${breakPercent}${breakDir}`,
    };

    const updated = [...saved, newEntry];

    // store previous state for undo
    setHistory([...history, saved] as any);

    setSaved(updated as any);

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    Alert.alert("Saved", "Putt recorded ✔️");

    setBreakPercent(null);
    setBreakDir(null);
    setSuggestion(null);
  };

  // ---------------- UNDO LAST SAVE ----------------
  const undoLast = async () => {
    if (history.length === 0) return;

    const previous = history[history.length - 1];
    const newHistory = history.slice(0, -1);

    setSaved(previous);
    setHistory(newHistory);

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(previous)
    );
  };

  // ---------------- DELETE ANY ENTRY ----------------
  const deletePutt = async (index: number) => {
    const updated = saved.filter((_, i) => i !== index);

    setSaved(updated);

    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updated)
    );
  };

  // ---------------- PREDICTION ----------------
  const getSuggestion = () => {
    if (hole == null || pin == null || ball == null) {
      Alert.alert("Missing Data", "Select hole, pin and ball first");
      return;
    }

    const matches = saved.filter(
      (p) =>
        String((p as any).hole) === String(hole) &&
        String((p as any).pin) === String(pin)
    );

    if (matches.length === 0) {
      setSuggestion("No data yet" as any);
      return;
    }

    const counts = {};

    matches.forEach((m) => {
      const key = (m as any).actual;
      counts[key as keyof typeof counts] = (counts[key as keyof typeof counts] as any as never[] as any as number | never[] as any as string | number || 0) + 1;
    });

    const best = Object.keys(counts).reduce((a, b) =>
      counts[a as keyof typeof counts] > counts[b as keyof typeof counts] ? a : b
    );

    setSuggestion(best as any);
  };

  return (
    <ScrollView contentContainerStyle={{ alignItems: "center", paddingTop: 60 }}>

      {/* HOLE */}
      <Text style={{ fontSize: 22 }}>Hole</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", width: 260 }}>
        {Array.from({ length: 18 }, (_, i) => i + 1).map((n) => (
          <Pressable
            key={n}
            onPress={() => setHole(n as any)}
            style={{
              width: 55,
              height: 45,
              margin: 4,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: hole === n ? "black" : "#ddd",
            }}
          >
            <Text style={{ color: hole === n ? "white" : "black" }}>{n}</Text>
          </Pressable>
        ))}
      </View>

      {/* PIN */}
      <Text style={{ fontSize: 22, marginTop: 20 }}>Pin</Text>

      <Pressable
        onPress={() => setPin("C" as any)}
        style={{
          padding: 12,
          marginBottom: 10,
          backgroundColor: pin === "C" ? "black" : "#ddd",
        }}
      >
        <Text style={{ color: pin === "C" ? "white" : "black" }}>Center</Text>
      </Pressable>

      <View style={{ flexDirection: "row", flexWrap: "wrap", width: 240 }}>
        {[1,2,3,4,5,6,7,8,9,10,11,12].map((n) => (
          <Pressable
            key={n}
            onPress={() => setPin(n as any)}
            style={{
              width: 60,
              height: 60,
              margin: 5,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: pin === n ? "black" : "#ddd",
            }}
          >
            <Text style={{ color: pin === n ? "white" : "black" }}>{n}</Text>
          </Pressable>
        ))}
      </View>

      {/* BALL */}
      <Text style={{ fontSize: 22, marginTop: 20 }}>Ball</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", width: 240 }}>
        {[1,2,3,4,5,6,7,8,9,10,11,12].map((n) => (
          <Pressable
            key={n}
            onPress={() => setBall(n as any)}
            style={{
              width: 60,
              height: 60,
              margin: 5,
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: ball === n ? "blue" : "#ddd",
            }}
          >
            <Text style={{ color: ball === n ? "white" : "black" }}>{n}</Text>
          </Pressable>
        ))}
      </View>

      {/* PREDICTION */}
      <Pressable
        onPress={getSuggestion}
        style={{
          marginTop: 20,
          padding: 14,
          backgroundColor: "purple",
        }}
      >
        <Text style={{ color: "white" }}>Get Read</Text>
      </Pressable>

      <Text style={{ marginTop: 10, fontSize: 26 }}>
        {suggestion ?? "-"}
      </Text>

      {/* BREAK */}
      <Text style={{ marginTop: 20 }}>Break %</Text>

      <View style={{ flexDirection: "row" }}>
        {[0,1,2,3,4].map((n) => (
          <Pressable
            key={n}
            onPress={() => setBreakPercent(n as any)}
            style={{
              padding: 10,
              margin: 5,
              backgroundColor: breakPercent === n ? "black" : "#ddd",
            }}
          >
            <Text style={{ color: breakPercent === n ? "white" : "black" }}>
              {n}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* DIRECTION */}
      <View style={{ flexDirection: "row" }}>
        <Pressable
          onPress={() => setBreakDir("L" as any)}
          style={{ padding: 14, margin: 5, backgroundColor: breakDir === "L" ? "black" : "#ddd" }}
        >
          <Text style={{ color: "white" }}>L</Text>
        </Pressable>

        <Pressable
          onPress={() => setBreakDir("R" as any)}
          style={{ padding: 14, margin: 5, backgroundColor: breakDir === "R" ? "black" : "#ddd" }}
        >
          <Text style={{ color: "white" }}>R</Text>
        </Pressable>
      </View>

      {/* SAVE + UNDO */}
      <Pressable
        onPress={savePutt}
        style={{ marginTop: 20, padding: 14, backgroundColor: "green" }}
      >
        <Text style={{ color: "white" }}>Save Putt</Text>
      </Pressable>

      <Pressable
        onPress={undoLast}
        style={{ marginTop: 10, padding: 14, backgroundColor: "orange" }}
      >
        <Text style={{ color: "white" }}>Undo Last</Text>
      </Pressable>

      {/* SAVED LIST */}
      <Text style={{ marginTop: 30, fontSize: 18 }}>Saved Putts</Text>

      {saved.map((item, index) => (
        <View
          key={index}
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            width: 320,
            padding: 8,
            marginTop: 5,
            backgroundColor: "#eee",
          }}
        >
          <Text>
            H{(item as any).hole} P{(item as any).pin} B{(item as any).ball} → {(item as any).actual}
          </Text>

          <Pressable
            onPress={() => deletePutt(index)}
            style={{ backgroundColor: "red", padding: 8 }}
          >
            <Text style={{ color: "white" }}>X</Text>
          </Pressable>
        </View>
      ))}

      <Text style={{ marginTop: 20 }}>
        Saved Count: {saved.length}
      </Text>

    </ScrollView>
  );
}