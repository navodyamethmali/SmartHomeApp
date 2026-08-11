import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ref, update } from "firebase/database";
import { db } from "../../firebaseConfig";

export type CombinedDevice = {
  floorId: string;
  floorName: string;
  id: string;
  name: string;
  type: string;
  state?: string;
  switches?: Record<string, string>;
  maxOnDuration?: number;
  turnedOnAt?: number | null;
  snapshotUrl?: string;
  schedule?: { start?: string; end?: string };
};

interface DeviceOverviewListProps {
  devices: CombinedDevice[];
  onSelectDevice?: (device: CombinedDevice) => void;
}

export default function DeviceOverviewList({ devices, onSelectDevice }: DeviceOverviewListProps) {
  const getDeviceIcon = (type: string) => {
    switch (type) {
      case "light":
        return "bulb-outline";
      case "outlet":
        return "outlet"; // icon replacement using custom or ionicon fallback
      case "iron":
        return "shirt-outline";
      case "camera":
        return "videocam-outline";
      case "multiswitch":
        return "options-outline";
      default:
        return "hardware-chip-outline";
    }
  };

  const isDeviceOn = (dev: CombinedDevice) => {
    if (dev.type === "multiswitch") {
      const switches = dev.switches || {};
      return Object.values(switches).some((val) => val === "ON") || dev.state === "ON";
    }
    return dev.state === "ON";
  };

  const handleToggle = (dev: CombinedDevice, e: any) => {
    if (e && e.stopPropagation) e.stopPropagation();

    if (dev.type === "camera") {
      if (onSelectDevice) onSelectDevice(dev);
      return;
    }

    const deviceRef = ref(db, `smarthome/floors/${dev.floorId}/devices/${dev.id}`);
    if (dev.type === "multiswitch") {
      const currentOn = isDeviceOn(dev);
      const target = currentOn ? "OFF" : "ON";
      update(deviceRef, {
        state: target,
        switches: { s1: target, s2: target, s3: target },
      });
    } else if (dev.type === "iron") {
      const currentOn = dev.state === "ON";
      if (!currentOn) {
        update(deviceRef, { state: "ON", turnedOnAt: Date.now() });
      } else {
        update(deviceRef, { state: "OFF", turnedOnAt: null });
      }
    } else {
      const nextState = dev.state === "ON" ? "OFF" : "ON";
      update(deviceRef, { state: nextState });
    }
  };

  return (
    <View style={styles.cardContainer}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Device Status Overview</Text>
        <Text style={styles.deviceCountText}>{devices.length} Devices</Text>
      </View>

      <ScrollView style={styles.deviceListScroll} showsVerticalScrollIndicator={false}>
        {devices.length === 0 ? (
          <Text style={styles.emptyText}>No devices available.</Text>
        ) : (
          devices.map((dev) => {
            const devOn = isDeviceOn(dev);
            const isCamera = dev.type === "camera";

            return (
              <TouchableOpacity
                key={`${dev.floorId}-${dev.id}`}
                style={styles.deviceRow}
                activeOpacity={0.8}
                onPress={() => onSelectDevice && onSelectDevice(dev)}
              >
                {/* Icon box */}
                <View style={[styles.iconBox, devOn ? styles.iconBoxOn : styles.iconBoxOff]}>
                  {dev.type === "outlet" ? (
                    <Ionicons name="power-outline" size={20} color={devOn ? "#ca8a04" : "#dc2626"} />
                  ) : (
                    <Ionicons
                      name={getDeviceIcon(dev.type) as any}
                      size={20}
                      color={devOn ? "#ca8a04" : "#dc2626"}
                    />
                  )}
                </View>

                {/* Device Info */}
                <View style={styles.deviceMeta}>
                  <Text style={styles.deviceName} numberOfLines={1}>
                    {dev.name}
                  </Text>
                  <Text style={styles.deviceSubtext}>
                    {dev.type === "iron"
                      ? "Safety Device"
                      : dev.type.charAt(0).toUpperCase() + dev.type.slice(1)}{" "}
                    • {dev.floorName}
                  </Text>
                </View>

                {/* Status Toggle / Badge */}
                {isCamera ? (
                  <View style={styles.onlineBadge}>
                    <Text style={styles.onlineBadgeText}>ONLINE</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.toggleBtn, devOn ? styles.toggleBtnOn : styles.toggleBtnOff]}
                    onPress={(e) => handleToggle(dev, e)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.toggleBtnText, devOn ? styles.toggleTextOn : styles.toggleTextOff]}>
                      {devOn ? "ON" : "OFF"}
                    </Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    elevation: 2,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    flex: 1,
    minHeight: 380,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  deviceCountText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  deviceListScroll: {
    flex: 1,
  },
  emptyText: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    marginTop: 24,
  },
  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 6,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  iconBoxOn: {
    backgroundColor: "#fef9c3",
    borderWidth: 1,
    borderColor: "#fde047",
  },
  iconBoxOff: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fca5a5",
  },
  deviceMeta: {
    flex: 1,
    marginRight: 10,
  },
  deviceName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0f172a",
  },
  deviceSubtext: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  onlineBadge: {
    backgroundColor: "#fef9c3",
    borderWidth: 1,
    borderColor: "#fde047",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  onlineBadgeText: {
    color: "#ca8a04",
    fontSize: 11,
    fontWeight: "700",
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    minWidth: 50,
    alignItems: "center",
  },
  toggleBtnOn: {
    backgroundColor: "#fef9c3",
    borderWidth: 1,
    borderColor: "#fde047",
  },
  toggleBtnOff: {
    backgroundColor: "#fee2e2",
    borderWidth: 1,
    borderColor: "#fca5a5",
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  toggleTextOn: {
    color: "#b45309",
  },
  toggleTextOff: {
    color: "#dc2626",
  },
});
