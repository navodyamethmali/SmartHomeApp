import { Ionicons } from "@expo/vector-icons";
import { ref, set, update } from "firebase/database";
import React, { useState } from "react";
import {
  Alert,
  DimensionValue,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../firebaseConfig";
import { CombinedDevice } from "./DeviceOverviewList";

type FloorData = {
  id: string;
  name: string;
  devices?: Record<string, any>;
};

interface LiveFloorViewProps {
  floors: FloorData[];
  onSelectDevice?: (dev: CombinedDevice) => void;
}

type DeviceInputRow = {
  id: string;
  deviceId: string;
  name: string;
  type: "light" | "outlet" | "camera" | "multiswitch" | "iron" | string;
  state: "ON" | "OFF";
};

export default function LiveFloorView({ floors, onSelectDevice }: LiveFloorViewProps) {
  const [selectedFloorId, setSelectedFloorId] = useState<string>(
    floors.length > 0 ? floors[0].id : ""
  );

  // Modal State matching mobile Add Floor feature structure
  const [modalVisible, setModalVisible] = useState(false);
  const [floorIdInput, setFloorIdInput] = useState("");
  const [floorNameInput, setFloorNameInput] = useState("");
  const [deviceInputs, setDeviceInputs] = useState<DeviceInputRow[]>([
    { id: "1", deviceId: "light1", name: "Living Room Light", type: "light", state: "OFF" },
  ]);

  const currentFloor = floors.find((f) => f.id === selectedFloorId) || floors[0];
  const floorName = currentFloor ? currentFloor.name : "Ground Floor";
  const devicesMap = currentFloor?.devices || {};
  const devicesList: CombinedDevice[] = Object.keys(devicesMap).map((key) => ({
    floorId: currentFloor?.id || "",
    floorName: floorName,
    id: key,
    ...devicesMap[key],
  }));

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

  const slots: Array<{ top: DimensionValue; left: DimensionValue }> = [
    { top: "25%", left: "28%" },
    { top: "22%", left: "64%" },
    { top: "20%", left: "80%" },
    { top: "58%", left: "24%" },
    { top: "62%", left: "58%" },
    { top: "56%", left: "78%" },
  ];

  const handleOpenModal = () => {
    const nextFloorNum = floors.length + 1;
    setFloorIdInput(`floor${nextFloorNum}`);
    setFloorNameInput(`Floor ${nextFloorNum}`);
    setDeviceInputs([
      { id: "1", deviceId: "light1", name: "Living Room Light", type: "light", state: "OFF" },
    ]);
    setModalVisible(true);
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
      setSelectedFloorId(cleanFloorId);
    } catch (error: any) {
      Alert.alert("Error", error?.message || "Failed to create floor.");
    }
  };

  return (
    <View style={styles.cardContainer}>
      {/* Live Floor View Header */}
      <View style={styles.cardHeader}>
        <View style={styles.headerLeftGroup}>
          <Text style={styles.cardTitle}>Live Floor View – {floorName}</Text>
          {floors.length > 1 && (
            <View style={styles.floorTabs}>
              {floors.map((fl) => (
                <TouchableOpacity
                  key={fl.id}
                  style={[
                    styles.floorTabBtn,
                    selectedFloorId === fl.id && styles.floorTabBtnActive,
                  ]}
                  onPress={() => setSelectedFloorId(fl.id)}
                >
                  <Text
                    style={[
                      styles.floorTabText,
                      selectedFloorId === fl.id && styles.floorTabTextActive,
                    ]}
                  >
                    {fl.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Add Device / Add Floor Pill Button matching uploaded image styling */}
        <TouchableOpacity
          style={styles.addPillBtn}
          onPress={handleOpenModal}
          activeOpacity={0.85}
        >
          <View style={styles.addIconCircle}>
            <Ionicons name="add" size={14} color="#2563eb" />
          </View>
          <Text style={styles.addPillBtnText}>Add Floor</Text>
        </TouchableOpacity>
      </View>

      {/* Blueprint Schematic */}
      <View style={styles.blueprintContainer}>
        <View style={styles.outerBorder} />
        <View style={[styles.wallLine, { left: "42%", top: 0, bottom: 0, width: 2 }]} />
        <View style={[styles.wallLine, { top: "50%", left: 0, right: 0, height: 2 }]} />
        <View style={[styles.wallLine, { left: "72%", top: "50%", bottom: 0, width: 2 }]} />

        {/* Room Labels */}
        <Text style={[styles.roomLabel, { top: 12, left: 16 }]}>Living Room</Text>
        <Text style={[styles.roomLabel, { top: 12, left: "46%" }]}>Kitchen</Text>
        <Text style={[styles.roomLabel, { top: 12, left: "76%" }]}>Balcony</Text>
        <Text style={[styles.roomLabel, { bottom: 12, left: 16 }]}>Bedroom 1</Text>
        <Text style={[styles.roomLabel, { bottom: 12, left: "46%" }]}>Hall</Text>
        <Text style={[styles.roomLabel, { bottom: 12, left: "76%" }]}>Bedroom 2</Text>

        {/* Door arc accents */}
        <View style={styles.doorArc1} />
        <View style={styles.doorArc2} />

        {/* Device Badges overlay */}
        {devicesList.slice(0, 6).map((dev, idx) => {
          const pos = slots[idx] || { top: "40%", left: "40%" };
          const isDevOn =
            dev.state === "ON" ||
            (dev.type === "multiswitch" &&
              dev.switches &&
              Object.values(dev.switches).some((s) => s === "ON"));

          const isCamera = dev.type === "camera";
          const isIron = dev.type === "iron";

          const handleNodePress = () => {
            if (isCamera) {
              if (onSelectDevice) onSelectDevice(dev);
              return;
            }

            const deviceRef = ref(db, `smarthome/floors/${dev.floorId}/devices/${dev.id}`);
            if (dev.type === "multiswitch") {
              const currentOn = isDevOn;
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

            if (onSelectDevice) onSelectDevice(dev);
          };

          const labelText = (
            dev.type === "multiswitch" ? "SWITCH" : dev.type || dev.name || "DEVICE"
          ).toUpperCase();

          return (
            <TouchableOpacity
              key={`${dev.floorId}-${dev.id}`}
              style={[styles.deviceNodeWrapper, pos]}
              onPress={handleNodePress}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.deviceNode,
                  isDevOn ? styles.nodeOn : styles.nodeOff,
                  isCamera && styles.nodeCamera,
                  isIron && isDevOn && styles.nodeIronAlert,
                ]}
              >
                <Ionicons
                  name={getDeviceIcon(dev.type) as any}
                  size={16}
                  color={isDevOn ? "#ca8a04" : "#dc2626"}
                />
                <View
                  style={[
                    styles.dotIndicator,
                    isDevOn ? styles.dotOn : styles.dotOff,
                  ]}
                />
              </View>

              <View
                style={[
                  styles.nodeLabelBadge,
                  isDevOn ? styles.labelBadgeOn : styles.labelBadgeOff,
                ]}
              >
                <Text
                  style={[
                    styles.nodeLabelText,
                    isDevOn ? styles.labelTextOn : styles.labelTextOff,
                  ]}
                  numberOfLines={1}
                >
                  {labelText}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Add Floor & Devices Modal Dialog (exact mobile structure adapted for web) */}
      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Floor & Devices</Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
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
    minHeight: 450,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  headerLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  floorTabs: {
    flexDirection: "row",
    gap: 6,
  },
  floorTabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
  },
  floorTabBtnActive: {
    backgroundColor: "#2563eb",
  },
  floorTabText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#64748b",
  },
  floorTabTextActive: {
    color: "#ffffff",
    fontWeight: "600",
  },

  /* Blue Pill Button matching uploaded image */
  addPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2563eb",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    elevation: 3,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  addIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  addPillBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  blueprintContainer: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#e2e8f0",
    position: "relative",
    overflow: "hidden",
    minHeight: 340,
  },
  outerBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: "#cbd5e1",
    margin: 10,
    borderRadius: 6,
  },
  wallLine: {
    position: "absolute",
    backgroundColor: "#cbd5e1",
  },
  roomLabel: {
    position: "absolute",
    color: "#334155",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  doorArc1: {
    position: "absolute",
    top: "20%",
    left: "42%",
    width: 24,
    height: 24,
    borderLeftWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: "#94a3b8",
    borderBottomLeftRadius: 24,
  },
  doorArc2: {
    position: "absolute",
    bottom: "20%",
    left: "72%",
    width: 24,
    height: 24,
    borderLeftWidth: 1.5,
    borderTopWidth: 1.5,
    borderColor: "#94a3b8",
    borderTopLeftRadius: 24,
  },
  deviceNodeWrapper: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  deviceNode: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
  },
  nodeLabelBadge: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 1,
    elevation: 2,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  labelBadgeOn: {
    backgroundColor: "#fef9c3",
    borderColor: "#eab308",
  },
  labelBadgeOff: {
    backgroundColor: "#fef2f2",
    borderColor: "#ef4444",
  },
  nodeLabelText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  labelTextOn: {
    color: "#b45309",
  },
  labelTextOff: {
    color: "#dc2626",
  },
  nodeOff: {
    borderWidth: 2,
    borderColor: "#ef4444",
    backgroundColor: "#fef2f2",
  },
  nodeOn: {
    borderWidth: 2,
    borderColor: "#eab308",
    backgroundColor: "#fef9c3",
  },
  nodeCamera: {
    borderWidth: 2,
    borderColor: "#eab308",
    backgroundColor: "#fef9c3",
  },
  nodeIronAlert: {
    borderColor: "#eab308",
    backgroundColor: "#fef9c3",
  },
  dotIndicator: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#ffffff",
  },
  dotOn: {
    backgroundColor: "#eab308",
  },
  dotOff: {
    backgroundColor: "#ef4444",
  },

  /* Modal Form Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    width: "100%",
    maxWidth: 560,
    maxHeight: "85%",
    padding: 24,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  closeBtn: {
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
    marginTop: 8,
  },
  textInput: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#0f172a",
    marginBottom: 12,
  },
  devicesHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 6,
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
