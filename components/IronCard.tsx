import { View, Text, Switch, StyleSheet } from "react-native";
import { ref, update } from "firebase/database";
import { db } from "../firebaseConfig";

export default function IronCard({ floorId, device }: { floorId: string; device: any }) {
  const isOn = device.state === "ON";

  const toggle = () => {
    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    if (isOn) {
      update(deviceRef, { state: "OFF", turnedOnAt: null });
    } else {
      update(deviceRef, { state: "ON", turnedOnAt: Date.now() });
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{device.id} (Iron)</Text>
      <Text>Status: {device.state}</Text>
      <Text>Max on: {device.maxOnDuration || 900}s</Text>
      <Switch value={isOn} onValueChange={toggle} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, padding: 14, backgroundColor: "#fee2e2", borderRadius: 10 },
  title: { fontWeight: "600", marginBottom: 6 },
});