import { View, FlatList, StyleSheet } from "react-native";
import { useEffect, useState } from "react";
import { useLocalSearchParams, Stack } from "expo-router";
import { ref, onValue } from "firebase/database";
import { db } from "../../firebaseConfig";
import OutletCard from "../../components/OutletCard";
import MultiSwitchCard from "../../components/MultiSwitchCard";
import IronCard from "../../components/IronCard";
import LightCard from "../../components/LightCard";
import CameraCard from "../../components/CameraCard";

export default function FloorDashboardScreen() {
  const { floorId } = useLocalSearchParams<{ floorId: string }>();
  const [devices, setDevices] = useState<any[]>([]);
  const [floorName, setFloorName] = useState<string>("");

  useEffect(() => {
    if (!floorId) return;
    const floorRef = ref(db, `smarthome/floors/${floorId}`);
    const unsubscribe = onValue(floorRef, (snapshot) => {
      const data = snapshot.val() || {};
      setFloorName(data.name || "");
      const devicesData = data.devices || {};
      const list = Object.keys(devicesData).map((key) => ({ id: key, ...devicesData[key] }));
      setDevices(list);
    });
    return () => unsubscribe();
  }, [floorId]);

  const renderDevice = (device: any) => {
    switch (device.type) {
      case "outlet":
        return <OutletCard key={device.id} floorId={floorId!} device={device} />;
      case "multiswitch":
        return <MultiSwitchCard key={device.id} floorId={floorId!} device={device} />;
      case "iron":
        return <IronCard key={device.id} floorId={floorId!} device={device} />;
      case "light":
        return <LightCard key={device.id} floorId={floorId!} device={device} />;
      case "camera":
        return <CameraCard key={device.id} floorId={floorId!} device={device} />;
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: floorName || (floorId ? floorId.charAt(0).toUpperCase() + floorId.slice(1) : "Floor Details"),
          headerStyle: { backgroundColor: "#f8fafc" },
          headerTintColor: "#0f172a",
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
        }}
      />
      <FlatList
        data={devices}
        keyExtractor={(item) => item.id}
        numColumns={2}
        renderItem={({ item }) => renderDevice(item)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: "#f8fafc",
  },
});