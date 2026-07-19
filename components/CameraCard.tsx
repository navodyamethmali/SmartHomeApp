import { View, Text, Image, StyleSheet } from "react-native";

export default function CameraCard({ device }: { device: any }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{device.id}</Text>
      <Image source={{ uri: device.snapshotUrl }} style={styles.image} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, margin: 6, padding: 10, backgroundColor: "#f1f5f9", borderRadius: 10 },
  title: { fontWeight: "600", marginBottom: 6 },
  image: { width: "100%", height: 100, borderRadius: 6 },
});