import { View, FlatList, StyleSheet } from "react-native";
import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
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

  useEffect(() => {
    if (!floorId) return;
    const devicesRef = ref(db, `smarthome/floors/${floorId}/devices`);
    const unsubscribe = onValue(devicesRef, (snapshot) => {
      const data = snapshot.val() || {};
      const list = Object.keys(data).map((key) => ({ id: key, ...data[key] }));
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
      <FlatList
        data={devices}
        keyExtractor={(item) => item.id}
        numColumns={2}
        renderItem={({ item }) => renderDevice(item)}
      />
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, padding: 10 } });