import { View, Text, FlatList, TouchableOpacity, StyleSheet } from "react-native";
import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "../../firebaseConfig";
import { useRouter } from "expo-router";

type Floor = { id: string; name: string };

export default function FloorListScreen() {
  const [floors, setFloors] = useState<Floor[]>([]);
  const router = useRouter();

  useEffect(() => {
    const floorsRef = ref(db, "smarthome/floors");
    // onValue listens LIVE — this gives you bidirectional sync
    const unsubscribe = onValue(floorsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.keys(data).map((key) => ({ id: key, ...data[key] }));
      setFloors(list);
    });
    return () => unsubscribe();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Floors</Text>
      <FlatList
        data={floors}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/floor/${item.id}` as any)}
          >
            <Text style={styles.cardText}>{item.name}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 60 },
  header: { fontSize: 22, fontWeight: "bold", marginBottom: 16 },
  card: { backgroundColor: "#e0e7ff", padding: 20, borderRadius: 10, marginBottom: 12 },
  cardText: { fontSize: 18, fontWeight: "600" },
});