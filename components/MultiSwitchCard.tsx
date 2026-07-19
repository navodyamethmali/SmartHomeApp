import { View, Text, Switch, StyleSheet } from "react-native";
import { ref, update } from "firebase/database";
import { db } from "../firebaseConfig";

export default function MultiSwitchCard({ floorId, device }: { floorId: string; device: any }) {
  const switches = device.switches || {};

  const toggleSwitch = (switchKey: string, current: string) => {
    const switchRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}/switches`);
    update(switchRef, { [switchKey]: current === "ON" ? "OFF" : "ON" });
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{device.id}</Text>
      {Object.keys(switches).map((key) => (
        <View key={key} style={styles.row}>
          <Text>{key}</Text>
          <Switch
            value={switches[key] === "ON"}
            onValueChange={() => toggleSwitch(key, switches[key])}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, padding: 14, backgroundColor: "#f1f5f9", borderRadius: 10 },
  title: { fontWeight: "600", marginBottom: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", marginVertical: 2 },
});