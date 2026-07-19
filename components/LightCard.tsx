import { View, Text, Switch, StyleSheet } from "react-native";
import { ref, update } from "firebase/database";
import { db } from "../firebaseConfig";

export default function LightCard({ floorId, device }: { floorId: string; device: any }) {
  const isOn = device.state === "ON";

  const toggle = () => {
    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    update(deviceRef, { state: isOn ? "OFF" : "ON" });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{device.id}</Text>
      <Text>Status: {device.state}</Text>
      <Text>Schedule: {device.schedule?.start} - {device.schedule?.end}</Text>
      <Switch value={isOn} onValueChange={toggle} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, padding: 14, backgroundColor: "#f1f5f9", borderRadius: 10 },
  title: { fontWeight: "600", marginBottom: 6 },
});