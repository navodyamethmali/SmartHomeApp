import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Alert,
  DimensionValue,
  Platform,
} from "react-native";
import { ref, onValue, set } from "firebase/database";
import { db } from "../../firebaseConfig";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import WebDashboard from "../../components/WebDashboard/WebDashboard";

type Device = {
  id?: string;
  name?: string;
  type?: "light" | "outlet" | "camera" | "multiswitch" | "iron" | string;
  state?: "ON" | "OFF" | string;
  switches?: Record<string, string>;
  snapshotUrl?: string;
  maxOnDuration?: number;
  turnedOnAt?: number | null;
  schedule?: { start: string; end: string };
};

type Floor = {
  id: string;
  name: string;
  createdAt?: number;
  devices?: Record<string, Device>;
};

export default function FloorListScreen() {
  const [floors, setFloors] = useState<Floor[]>([]);
  const [isWebView, setIsWebView] = useState(Platform.OS === "web");
  const [modalVisible, setModalVisible] = useState(false);
  const [floorIdInput, setFloorIdInput] = useState("");
  const [floorNameInput, setFloorNameInput] = useState("");
  const [deviceInputs, setDeviceInputs] = useState<
    Array<{ id: string; deviceId: string; name: string; type: string; state: "ON" | "OFF" }>
  >([
    { id: "1", deviceId: "light1", name: "Living Room Light", type: "light", state: "OFF" },
  ]);

  const router = useRouter();

  useEffect(() => {
    const floorsRef = ref(db, "smarthome/floors");
    const unsubscribe = onValue(floorsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const list: Floor[] = Object.keys(data).map((key) => ({
        id: key,
        ...data[key],
      }));

      // Sort floors so newer floors (or higher floor numbers floor1, floor2, floor3) appear at the bottom
      list.sort((a, b) => {
        if (a.createdAt && b.createdAt) {
          return a.createdAt - b.createdAt;
        }
        return a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: "base" });
      });

      setFloors(list);
    });
    return () => unsubscribe();
  }, []);

  const countFloorDevices = (floor: Floor) => {
    if (!floor.devices) return { total: 0, active: 0 };
    const deviceList = Object.values(floor.devices);
    const total = deviceList.length;
    let active = 0;

    deviceList.forEach((device) => {
      if (device.type === "multiswitch") {
        const switches = device.switches || {};
        const isAnySwitchOn = Object.values(switches).some((val) => val === "ON");
        if (isAnySwitchOn || device.state === "ON") {
          active += 1;
        }
      } else if (device.state === "ON") {
        active += 1;
      }
    });

    return { total, active };
  };

  const handleAddDeviceRow = () => {
    const nextNum = deviceInputs.length + 1;
    setDeviceInputs((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        deviceId: `device${nextNum}`,
        name: `Device ${nextNum}`,
        type: "light",
        state: "OFF",
      },
    ]);
  };

  const handleRemoveDeviceRow = (id: string) => {
    if (deviceInputs.length === 1) {
      Alert.alert("Notice", "At least one device is required per floor.");
      return;
    }
    setDeviceInputs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCreateFloor = async () => {
    if (!floorIdInput.trim()) {
      Alert.alert("Missing Floor ID", "Please enter a floor ID (e.g. floor3).");
      return;
    }
    if (!floorNameInput.trim()) {
      Alert.alert("Missing Floor Name", "Please enter a floor name.");
      return;
    }

    try {
      const cleanFloorId = floorIdInput.trim();
      const floorRef = ref(db, `smarthome/floors/${cleanFloorId}`);
      const devicesObject: Record<string, any> = {};

      deviceInputs.forEach((dev, idx) => {
        const devKey = dev.deviceId.trim() || `${dev.type}${idx + 1}`;
        
        if (dev.type === "multiswitch") {
          devicesObject[devKey] = {
            name: dev.name.trim() || "Multi-Switch",
            type: "multiswitch",
            switches: {
              s1: dev.state,
              s2: "OFF",
              s3: "OFF",
            },
          };
        } else if (dev.type === "iron") {
          devicesObject[devKey] = {
            name: dev.name.trim() || "Iron",
            type: "iron",
            state: dev.state,
            maxOnDuration: 900,
            turnedOnAt: dev.state === "ON" ? Date.now() : null,
          };
        } else if (dev.type === "camera") {
          devicesObject[devKey] = {
            name: dev.name.trim() || "Camera",
            type: "camera",
            snapshotUrl: "https://picsum.photos/300",
          };
        } else if (dev.type === "light") {
          devicesObject[devKey] = {
            name: dev.name.trim() || "Light",
            type: "light",
            state: dev.state,
            schedule: {
              start: "18:00",
              end: "22:00",
            },
          };
        } else {
          devicesObject[devKey] = {
            name: dev.name.trim() || `${dev.type} device`,
            type: dev.type,
            state: dev.state,
          };
        }
      });

      await set(floorRef, {
        name: floorNameInput.trim(),
        devices: devicesObject,
        createdAt: Date.now(),
      });

      setModalVisible(false);
      setFloorIdInput("");
      setFloorNameInput("");
      setDeviceInputs([
        { id: "1", deviceId: "light1", name: "Living Room Light", type: "light", state: "OFF" },
      ]);
    } catch (error: any) {
      Alert.alert("Error", error?.message || "Failed to create floor.");
    }
  };

  const getDeviceIcon = (type?: string) => {
    switch (type) {
      case "light":
        return "bulb-outline";
      case "outlet":
        return "power-outline";
      case "camera":
        return "videocam-outline";
      case "multiswitch":
        return "options-outline";
      case "iron":
        return "shirt-outline";
      default:
        return "hardware-chip-outline";
    }
  };

  const renderFloorPlan = (floor: Floor) => {
    const devices = floor.devices ? Object.values(floor.devices) : [];
    // Fixed relative position slots on floor plan blueprint grid
    const slots: Array<{ top: DimensionValue; left: DimensionValue }> = [
      { top: "22%", left: "28%" },
      { top: "18%", left: "62%" },
      { top: "16%", left: "78%" },
      { top: "45%", left: "22%" },
      { top: "48%", left: "55%" },
      { top: "46%", left: "74%" },
    ];

    return (
      <View style={styles.floorPlanContainer}>
        {/* Outer blueprint border and room division lines */}
        <View style={styles.blueprintGrid}>
          {/* Main outer wall */}
          <View style={styles.blueprintOuterWall} />
          {/* Internal wall dividers */}
          <View style={[styles.blueprintLine, { left: "38%", top: 0, bottom: 0, width: 2 }]} />
          {/* Door swings representation */}
          <View style={styles.doorArc1} />
          <View style={styles.doorArc2} />
          <View style={styles.doorArc3} />
          <View style={[styles.blueprintLine, { top: "50%", left: 0, right: 0, height: 1.5 }]} />
          <View style={[styles.blueprintLine, { left: "70%", top: "50%", bottom: 0, width: 1.5 }]} />
        </View>

        {/* Device icons placed on blueprint */}
        {devices.slice(0, 6).map((dev, idx) => {
          const pos: { top: DimensionValue; left: DimensionValue } = slots[idx] || { top: "30%", left: "40%" };
          const isDevOn =
            dev.state === "ON" ||
            (dev.type === "multiswitch" &&
              dev.switches &&
              Object.values(dev.switches).some((s) => s === "ON"));

          return (
            <View
              key={idx}
              style={[
                styles.deviceBadge,
                pos,
                isDevOn ? styles.deviceBadgeOn : styles.deviceBadgeOff,
              ]}
            >
              <Ionicons
                name={getDeviceIcon(dev.type) as any}
                size={14}
                color={isDevOn ? "#16a34a" : "#475569"}
              />
              <View
                style={[
                  styles.deviceDotIndicator,
                  isDevOn ? styles.dotOn : styles.dotOff,
                ]}
              />
            </View>
          );
        })}
      </View>
    );
  };

  if (isWebView) {
    return <WebDashboard />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
      <View style={styles.container}>
        {/* Top Navigation Header */}
        <View style={styles.topHeader}>
          <TouchableOpacity style={styles.iconPillButton} activeOpacity={0.7}>
            <Ionicons name="menu-outline" size={22} color="#0f172a" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.mainTitle}>My Home</Text>
            <Text style={styles.subGreeting}>Hello, Navodya 👋</Text>
          </View>
          <TouchableOpacity style={styles.iconPillButton} activeOpacity={0.7}>
            <Ionicons name="notifications-outline" size={20} color="#0f172a" />
          </TouchableOpacity>
        </View>

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Floors</Text>
          <TouchableOpacity
            style={styles.addFloorButton}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="add" size={20} color="#2563eb" style={{ marginRight: 2 }} />
            <Text style={styles.addFloorText}>Add Floor</Text>
          </TouchableOpacity>
        </View>

        {/* List of Floor Cards */}
        <FlatList
          data={floors}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const stats = countFloorDevices(item);
            return (
              <TouchableOpacity
                style={styles.floorCard}
                activeOpacity={0.9}
                onPress={() => router.push(`/floor/${item.id}` as any)}
              >
                {/* Floor Header Info */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.cardInfo}>
                    <Text style={styles.floorTitle}>{item.name}</Text>
                    <Text style={styles.floorStatsText}>
                      {stats.total} Devices • {stats.active} Active
                    </Text>
                  </View>
                  <View style={styles.chevronCircle}>
                    <Ionicons name="chevron-forward" size={18} color="#64748b" />
                  </View>
                </View>

                {/* Blueprint Graphic */}
                {renderFloorPlan(item)}
              </TouchableOpacity>
            );
          }}
        />

        {/* Add Floor Modal Form */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add New Floor</Text>
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={styles.closeModalButton}
                >
                  <Ionicons name="close" size={22} color="#64748b" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.modalScrollView}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.inputLabel}>Floor ID (Database Key)</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. floor3, floor_ground"
                  placeholderTextColor="#94a3b8"
                  value={floorIdInput}
                  onChangeText={setFloorIdInput}
                  autoCapitalize="none"
                />

                <Text style={styles.inputLabel}>Floor Name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Ground Floor, Third Floor"
                  placeholderTextColor="#94a3b8"
                  value={floorNameInput}
                  onChangeText={setFloorNameInput}
                />

                <View style={styles.devicesHeaderRow}>
                  <Text style={styles.inputLabel}>Floor Devices</Text>
                  <TouchableOpacity
                    onPress={handleAddDeviceRow}
                    style={styles.addDeviceRowBtn}
                  >
                    <Ionicons name="add-circle" size={18} color="#2563eb" />
                    <Text style={styles.addDeviceRowText}>Add Device</Text>
                  </TouchableOpacity>
                </View>

                {deviceInputs.map((dev, index) => (
                  <View key={dev.id} style={styles.deviceFormCard}>
                    <View style={styles.deviceFormHeader}>
                      <Text style={styles.deviceFormIndex}>Device #{index + 1}</Text>
                      {deviceInputs.length > 1 && (
                        <TouchableOpacity
                          onPress={() => handleRemoveDeviceRow(dev.id)}
                          style={styles.removeDeviceBtn}
                        >
                          <Ionicons name="trash-outline" size={18} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>

                    <Text style={styles.subInputLabel}>Device ID (Key)</Text>
                    <TextInput
                      style={styles.deviceInputName}
                      placeholder="e.g. light3, camera1, outlet2"
                      placeholderTextColor="#94a3b8"
                      value={dev.deviceId}
                      onChangeText={(val) => {
                        setDeviceInputs((prev) =>
                          prev.map((d) => (d.id === dev.id ? { ...d, deviceId: val } : d))
                        );
                      }}
                      autoCapitalize="none"
                    />

                    <Text style={styles.subInputLabel}>Device Name</Text>
                    <TextInput
                      style={styles.deviceInputName}
                      placeholder="Device Name (e.g. Ceiling Lamp)"
                      placeholderTextColor="#94a3b8"
                      value={dev.name}
                      onChangeText={(val) => {
                        setDeviceInputs((prev) =>
                          prev.map((d) => (d.id === dev.id ? { ...d, name: val } : d))
                        );
                      }}
                    />

                    {/* Device Type Selector */}
                    <Text style={styles.subInputLabel}>Device Type</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      style={styles.typePickerScroll}
                    >
                      {[
                        { type: "light", label: "Light", icon: "bulb-outline" },
                        { type: "outlet", label: "Outlet", icon: "power-outline" },
                        { type: "camera", label: "Camera", icon: "videocam-outline" },
                        { type: "multiswitch", label: "Switch", icon: "options-outline" },
                        { type: "iron", label: "Iron", icon: "shirt-outline" },
                      ].map((item) => {
                        const isSelected = dev.type === item.type;
                        return (
                          <TouchableOpacity
                            key={item.type}
                            style={[
                              styles.typePill,
                              isSelected && styles.typePillSelected,
                            ]}
                            onPress={() => {
                              setDeviceInputs((prev) =>
                                prev.map((d) =>
                                  d.id === dev.id ? { ...d, type: item.type } : d
                                )
                              );
                            }}
                          >
                            <Ionicons
                              name={item.icon as any}
                              size={16}
                              color={isSelected ? "#ffffff" : "#475569"}
                            />
                            <Text
                              style={[
                                styles.typePillText,
                                isSelected && styles.typePillTextSelected,
                              ]}
                            >
                              {item.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    {/* Initial State Selector */}
                    <Text style={styles.subInputLabel}>Initial State</Text>
                    <View style={styles.stateSegmentContainer}>
                      <TouchableOpacity
                        style={[
                          styles.stateSegmentBtn,
                          dev.state === "OFF" && styles.stateSegmentBtnOff,
                        ]}
                        onPress={() => {
                          setDeviceInputs((prev) =>
                            prev.map((d) =>
                              d.id === dev.id ? { ...d, state: "OFF" } : d
                            )
                          );
                        }}
                      >
                        <Text
                          style={[
                            styles.stateSegmentText,
                            dev.state === "OFF" && styles.stateSegmentTextOff,
                          ]}
                        >
                          OFF
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.stateSegmentBtn,
                          dev.state === "ON" && styles.stateSegmentBtnOn,
                        ]}
                        onPress={() => {
                          setDeviceInputs((prev) =>
                            prev.map((d) =>
                              d.id === dev.id ? { ...d, state: "ON" } : d
                            )
                          );
                        }}
                      >
                        <Text
                          style={[
                            styles.stateSegmentText,
                            dev.state === "ON" && styles.stateSegmentTextOn,
                          ]}
                        >
                          ON
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.modalFooterActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.submitBtn}
                  onPress={handleCreateFloor}
                >
                  <Text style={styles.submitBtnText}>Create Floor</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: "#f8fafc",
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    marginTop: 8,
  },
  iconPillButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#f1f5f9",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  headerTitleContainer: {
    alignItems: "center",
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
  },
  subGreeting: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 2,
    fontWeight: "500",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: -0.3,
  },
  addFloorButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  addFloorText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2563eb",
  },
  listContent: {
    paddingBottom: 24,
  },
  floorCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
    elevation: 3,
    shadowColor: "#1e293b",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  cardHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardInfo: {
    flex: 1,
  },
  floorTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  floorStatsText: {
    fontSize: 14,
    color: "#64748b",
    marginTop: 4,
    fontWeight: "500",
  },
  chevronCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
  },

  /* Blueprint Graphic Styles */
  floorPlanContainer: {
    height: 130,
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    position: "relative",
  },
  blueprintGrid: {
    ...StyleSheet.absoluteFillObject,
    padding: 10,
  },
  blueprintOuterWall: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1.5,
    borderColor: "#1e293b",
    margin: 8,
    borderRadius: 6,
  },
  blueprintLine: {
    position: "absolute",
    backgroundColor: "#1e293b",
  },
  doorArc1: {
    position: "absolute",
    top: "16%",
    left: "38%",
    width: 22,
    height: 22,
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: "#94a3b8",
    borderBottomLeftRadius: 20,
  },
  doorArc2: {
    position: "absolute",
    bottom: "16%",
    left: "38%",
    width: 22,
    height: 22,
    borderLeftWidth: 1.5,
    borderTopWidth: 1.5,
    borderColor: "#94a3b8",
    borderTopLeftRadius: 20,
  },
  doorArc3: {
    position: "absolute",
    bottom: "16%",
    left: "70%",
    width: 22,
    height: 22,
    borderLeftWidth: 1.5,
    borderTopWidth: 1.5,
    borderColor: "#94a3b8",
    borderTopLeftRadius: 20,
  },
  deviceBadge: {
    position: "absolute",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  deviceBadgeOff: {
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  deviceBadgeOn: {
    borderWidth: 2,
    borderColor: "#22c55e",
    backgroundColor: "#ffffff",
  },
  deviceDotIndicator: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotOn: {
    backgroundColor: "#22c55e",
  },
  dotOff: {
    backgroundColor: "#cbd5e1",
  },

  /* Modal Form Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "85%",
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  closeModalButton: {
    padding: 4,
  },
  modalScrollView: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0f172a",
    marginBottom: 16,
  },
  devicesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 4,
  },
  addDeviceRowBtn: {
    flexDirection: "row",
    alignItems: "center",
  },
  addDeviceRowText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#2563eb",
    marginLeft: 4,
  },
  deviceFormCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 14,
  },
  deviceFormHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  deviceFormIndex: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748b",
    textTransform: "uppercase",
  },
  removeDeviceBtn: {
    padding: 4,
  },
  deviceInputName: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: "#0f172a",
    marginBottom: 10,
  },
  subInputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
    marginBottom: 6,
    marginTop: 2,
  },
  typePickerScroll: {
    flexDirection: "row",
    marginBottom: 12,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  typePillSelected: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  typePillText: {
    fontSize: 13,
    fontWeight: "500",
    color: "#475569",
    marginLeft: 6,
  },
  typePillTextSelected: {
    color: "#ffffff",
    fontWeight: "600",
  },
  stateSegmentContainer: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    padding: 3,
  },
  stateSegmentBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
  },
  stateSegmentBtnOff: {
    backgroundColor: "#ffffff",
  },
  stateSegmentBtnOn: {
    backgroundColor: "#16a34a",
  },
  stateSegmentText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748b",
  },
  stateSegmentTextOff: {
    color: "#0f172a",
  },
  stateSegmentTextOn: {
    color: "#ffffff",
  },
  modalFooterActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#475569",
  },
  submitBtn: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#2563eb",
    alignItems: "center",
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#ffffff",
  },
});