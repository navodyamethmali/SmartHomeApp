import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  Dimensions,
} from "react-native";
import { ref, update } from "firebase/database";
import { db } from "../firebaseConfig";
import { Ionicons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

// Formatting helpers
const convert24To12 = (time24?: string) => {
  if (!time24) return "12:00 PM";
  const parts = time24.split(":");
  if (parts.length < 2) return "12:00 PM";
  const hour = parseInt(parts[0], 10);
  const min = parseInt(parts[1], 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  const formattedHour = hour12 < 10 ? `0${hour12}` : `${hour12}`;
  const formattedMin = min < 10 ? `0${min}` : `${min}`;
  return `${formattedHour}:${formattedMin} ${ampm}`;
};

const convert12To24 = (time12: string) => {
  const match = time12.match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "12:00";
  let [_, hourStr, minStr, ampm] = match;
  let hour = parseInt(hourStr, 10);
  const min = parseInt(minStr, 10);
  if (ampm.toUpperCase() === "PM" && hour < 12) hour += 12;
  if (ampm.toUpperCase() === "AM" && hour === 12) hour = 0;
  const formattedHour = hour < 10 ? `0${hour}` : `${hour}`;
  const formattedMin = min < 10 ? `0${min}` : `${min}`;
  return `${formattedHour}:${formattedMin}`;
};

export default function LightCard({ floorId, device }: { floorId: string; device: any }) {
  const [modalVisible, setModalVisible] = useState(false);
  const isOn = device.state === "ON";

  // Schedule States
  const [schedStart, setSchedStart] = useState("06:00 PM");
  const [schedEnd, setSchedEnd] = useState("10:00 PM");
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [pickerField, setPickerField] = useState<"start" | "end">("start");

  // Custom Time Picker states
  const [selectedHour, setSelectedHour] = useState("06");
  const [selectedMinute, setSelectedMinute] = useState("00");
  const [selectedAmpm, setSelectedAmpm] = useState("PM");

  // Sync initial database schedule when modal opens or device updates
  useEffect(() => {
    if (device.schedule) {
      setSchedStart(convert24To12(device.schedule.start));
      setSchedEnd(convert24To12(device.schedule.end));
    }
  }, [device.schedule, modalVisible]);

  // Scheduler Logic: Track current local time in "HH:MM" 24h format
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, "0");
      const m = String(now.getMinutes()).padStart(2, "0");
      setCurrentTimeStr(`${h}:${m}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Monitor schedule boundaries and toggle light
  useEffect(() => {
    if (!device.schedule || !device.schedule.start || !device.schedule.end) return;

    const { start, end } = device.schedule;

    if (currentTimeStr === start && device.state !== "ON") {
      const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
      update(deviceRef, { state: "ON" });
    } else if (currentTimeStr === end && device.state !== "OFF") {
      const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
      update(deviceRef, { state: "OFF" });
    }
  }, [currentTimeStr, device.schedule, device.state, floorId, device.id]);

  const togglePower = (targetState: "ON" | "OFF") => {
    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    update(deviceRef, { state: targetState });
  };

  const handleSaveSchedule = () => {
    const start24 = convert12To24(schedStart);
    const end24 = convert12To24(schedEnd);

    // Calculate initial state immediately
    const now = new Date();
    const h = String(now.getHours()).padStart(2, "0");
    const m = String(now.getMinutes()).padStart(2, "0");
    const currentStr = `${h}:${m}`;

    let targetState = "OFF";
    if (start24 < end24) {
      if (currentStr >= start24 && currentStr < end24) {
        targetState = "ON";
      }
    } else {
      if (currentStr >= start24 || currentStr < end24) {
        targetState = "ON";
      }
    }

    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    update(deviceRef, {
      schedule: { start: start24, end: end24 },
      state: targetState,
    });
    alert("Schedule updated successfully!");
  };

  const openTimePicker = (field: "start" | "end") => {
    setPickerField(field);
    const currentVal = field === "start" ? schedStart : schedEnd;
    const match = currentVal.match(/^(\d{2}):(\d{2})\s*(AM|PM)$/i);
    if (match) {
      setSelectedHour(match[1]);
      setSelectedMinute(match[2]);
      setSelectedAmpm(match[3].toUpperCase());
    }
    setShowTimePicker(true);
  };

  const confirmTimeSelection = () => {
    const formatted = `${selectedHour}:${selectedMinute} ${selectedAmpm}`;
    if (pickerField === "start") {
      setSchedStart(formatted);
    } else {
      setSchedEnd(formatted);
    }
    setShowTimePicker(false);
  };

  const deviceName = device.id === "light1" ? "Living Room Light" : "Bedroom Light";

  return (
    <>
      {/* Dashboard Preview Card */}
      <TouchableOpacity style={styles.card} onPress={() => setModalVisible(true)} activeOpacity={0.8}>
        <View style={styles.iconContainer}>
          <Image source={require("../assets/images/light_bulb.png")} style={styles.cardImage} />
          <View style={[styles.statusIndicator, isOn ? styles.statusOn : styles.statusOff]} />
        </View>
        <View style={styles.content}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {deviceName}
          </Text>
          <Text style={styles.subtitle}>Light</Text>
          <View style={styles.footer}>
            <Text style={[styles.statusText, isOn ? styles.textOn : styles.textOff]}>
              {device.state}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
          </View>
        </View>
      </TouchableOpacity>

      {/* Control Detail Modal */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="fullScreen">
        <SafeAreaView style={styles.modalSafeArea}>
          <ScrollView contentContainerStyle={styles.modalContainer} bounces={false}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity style={styles.headerIconBtn} onPress={() => setModalVisible(false)}>
                <Ionicons name="arrow-back" size={24} color="#1e293b" />
              </TouchableOpacity>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {deviceName}
              </Text>
              <TouchableOpacity style={styles.headerIconBtn}>
                <Ionicons name="ellipsis-vertical" size={24} color="#1e293b" />
              </TouchableOpacity>
            </View>

            {/* Circle Display */}
            <View style={styles.imageSection}>
              <View style={styles.deviceCircle}>
                <Image source={require("../assets/images/light_bulb.png")} style={styles.deviceImage} />
              </View>
            </View>

            {/* Status Segmented Control */}
            <View style={styles.statusSection}>
              <View style={styles.statusLabelRow}>
                <Text style={styles.statusTitle}>Status</Text>
                <Text style={[styles.statusState, isOn ? styles.statusOnText : styles.statusOffText]}>
                  {device.state}
                </Text>
              </View>
              <View style={styles.toggleButtonGroup}>
                <TouchableOpacity
                  style={[styles.toggleBtn, isOn && styles.toggleBtnActive]}
                  onPress={() => togglePower("ON")}
                >
                  <Text style={[styles.toggleBtnText, isOn && styles.toggleBtnTextActive]}>ON</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleBtn, !isOn && styles.toggleBtnActiveOff]}
                  onPress={() => togglePower("OFF")}
                >
                  <Text style={[styles.toggleBtnText, !isOn && styles.toggleBtnTextActive]}>OFF</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Schedule Section */}
            <View style={styles.controlBlock}>
              <Text style={styles.blockTitle}>Schedule</Text>
              <View style={styles.scheduleRow}>
                <TouchableOpacity style={styles.timeBox} onPress={() => openTimePicker("start")}>
                  <Text style={styles.timeLabel}>From</Text>
                  <Text style={styles.timeValue}>{schedStart}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.timeBox} onPress={() => openTimePicker("end")}>
                  <Text style={styles.timeLabel}>To</Text>
                  <Text style={styles.timeValue}>{schedEnd}</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveSchedule}>
                <Text style={styles.saveBtnText}>Save Schedule</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Time Picker Modal Overlay */}
          <Modal visible={showTimePicker} transparent animationType="fade">
            <View style={styles.pickerBackdrop}>
              <View style={styles.pickerCard}>
                <Text style={styles.pickerTitle}>
                  Select {pickerField === "start" ? "Start" : "End"} Time
                </Text>
                <View style={styles.pickerSelectorContainer}>
                  {/* Hour */}
                  <View style={styles.pickerColumn}>
                    <Text style={styles.pickerColHeader}>Hour</Text>
                    <ScrollView style={styles.pickerScroll}>
                      {Array.from({ length: 12 }, (_, i) => {
                        const h = String(i + 1).padStart(2, "0");
                        const selected = selectedHour === h;
                        return (
                          <TouchableOpacity
                            key={h}
                            style={[styles.pickerItem, selected && styles.pickerItemSelected]}
                            onPress={() => setSelectedHour(h)}
                          >
                            <Text style={[styles.pickerItemText, selected && styles.pickerItemTextSelected]}>
                              {h}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>

                  {/* Minute */}
                  <View style={styles.pickerColumn}>
                    <Text style={styles.pickerColHeader}>Min</Text>
                    <ScrollView style={styles.pickerScroll}>
                      {["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"].map((m) => {
                        const selected = selectedMinute === m;
                        return (
                          <TouchableOpacity
                            key={m}
                            style={[styles.pickerItem, selected && styles.pickerItemSelected]}
                            onPress={() => setSelectedMinute(m)}
                          >
                            <Text style={[styles.pickerItemText, selected && styles.pickerItemTextSelected]}>
                              {m}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>

                  {/* AM/PM */}
                  <View style={styles.pickerColumn}>
                    <Text style={styles.pickerColHeader}>Period</Text>
                    <View style={styles.pickerScroll}>
                      {["AM", "PM"].map((p) => {
                        const selected = selectedAmpm === p;
                        return (
                          <TouchableOpacity
                            key={p}
                            style={[styles.pickerItem, selected && styles.pickerItemSelected]}
                            onPress={() => setSelectedAmpm(p)}
                          >
                            <Text style={[styles.pickerItemText, selected && styles.pickerItemTextSelected]}>
                              {p}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                </View>
                <View style={styles.pickerActions}>
                  <TouchableOpacity style={styles.pickerCancel} onPress={() => setShowTimePicker(false)}>
                    <Text style={styles.pickerCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.pickerConfirm} onPress={confirmTimeSelection}>
                    <Text style={styles.pickerConfirmText}>OK</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    margin: 6,
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#f8fafc",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    marginBottom: 12,
  },
  cardImage: {
    width: 40,
    height: 40,
    resizeMode: "contain",
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    position: "absolute",
    right: 0,
    bottom: 0,
    borderWidth: 2,
    borderColor: "#ffffff",
  },
  statusOn: {
    backgroundColor: "#16a34a",
  },
  statusOff: {
    backgroundColor: "#94a3b8",
  },
  content: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 10,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  textOn: {
    color: "#16a34a",
  },
  textOff: {
    color: "#64748b",
  },
  // Modal details styles
  modalSafeArea: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  modalContainer: {
    padding: 24,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  headerIconBtn: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1e293b",
    flex: 1,
    textAlign: "center",
    marginHorizontal: 12,
  },
  imageSection: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 12,
  },
  deviceCircle: {
    width: width * 0.65,
    height: width * 0.65,
    borderRadius: (width * 0.65) / 2,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2b5bf4",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  deviceImage: {
    width: "80%",
    height: "80%",
    resizeMode: "contain",
  },
  statusSection: {
    marginVertical: 20,
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  statusLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
  },
  statusState: {
    fontSize: 18,
    fontWeight: "800",
  },
  statusOnText: {
    color: "#16a34a",
  },
  statusOffText: {
    color: "#94a3b8",
  },
  toggleButtonGroup: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 16,
    padding: 4,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  toggleBtnActive: {
    backgroundColor: "#2b5bf4",
  },
  toggleBtnActiveOff: {
    backgroundColor: "#e2e8f0",
  },
  toggleBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#64748b",
  },
  toggleBtnTextActive: {
    color: "#fff",
  },
  controlBlock: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 16,
  },
  scheduleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  timeBox: {
    width: "48%",
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    padding: 16,
  },
  timeLabel: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 4,
  },
  timeValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
  },
  saveBtn: {
    backgroundColor: "#2b5bf4",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    shadowColor: "#2b5bf4",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  // Picker modal styles
  pickerBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    width: width * 0.85,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 20,
    textAlign: "center",
  },
  pickerSelectorContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    height: 180,
  },
  pickerColumn: {
    flex: 1,
    alignItems: "center",
  },
  pickerColHeader: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748b",
    marginBottom: 8,
  },
  pickerScroll: {
    width: "100%",
  },
  pickerItem: {
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 8,
    marginVertical: 2,
  },
  pickerItemSelected: {
    backgroundColor: "#eff6ff",
  },
  pickerItemText: {
    fontSize: 15,
    color: "#475569",
    fontWeight: "500",
  },
  pickerItemTextSelected: {
    color: "#2b5bf4",
    fontWeight: "700",
  },
  pickerActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 16,
  },
  pickerCancel: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
  },
  pickerCancelText: {
    color: "#64748b",
    fontWeight: "600",
  },
  pickerConfirm: {
    backgroundColor: "#2b5bf4",
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 8,
  },
  pickerConfirmText: {
    color: "#fff",
    fontWeight: "600",
  },
});