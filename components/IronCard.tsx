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

export default function IronCard({ floorId, device }: { floorId: string; device: any }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const isOn = device.state === "ON";

  // Slider State (Minutes)
  const [ironSliderMin, setIronSliderMin] = useState(15);
  const sliderWidth = width - 48; // padding margins

  // Keep slider synced to firebase when device updates or modal opens
  useEffect(() => {
    if (device.maxOnDuration !== undefined) {
      setIronSliderMin(Math.round(device.maxOnDuration / 60));
    }
  }, [device.maxOnDuration, modalVisible]);

  // Timer Tick
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Monitor auto-off
  useEffect(() => {
    if (isOn && device.turnedOnAt) {
      const elapsedMs = currentTime - device.turnedOnAt;
      const maxMs = (device.maxOnDuration || 900) * 1000;
      if (elapsedMs >= maxMs) {
        // Automatically switch OFF
        const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
        update(deviceRef, { state: "OFF", turnedOnAt: null });
      }
    }
  }, [currentTime, isOn, device.turnedOnAt, device.maxOnDuration, floorId, device.id]);

  const togglePower = (targetState: "ON" | "OFF") => {
    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    if (targetState === "ON") {
      update(deviceRef, { state: "ON", turnedOnAt: Date.now() });
    } else {
      update(deviceRef, { state: "OFF", turnedOnAt: null });
    }
  };

  const handleSliderTouch = (event: any) => {
    const touchX = event.nativeEvent.locationX;
    let pct = touchX / sliderWidth;
    if (pct < 0) pct = 0;
    if (pct > 1) pct = 1;
    const minVal = 1;
    const maxVal = 60;
    const roundedMin = Math.round(minVal + pct * (maxVal - minVal));
    setIronSliderMin(roundedMin);
  };

  const handleSliderRelease = () => {
    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    update(deviceRef, { maxOnDuration: ironSliderMin * 60 });
  };

  // Remaining and elapsed time calculations
  let elapsedMin = 0;
  let elapsedSec = 0;
  let remainingMin = 0;
  let remainingSec = 0;
  const maxDurationSec = device.maxOnDuration || 900;

  if (isOn && device.turnedOnAt) {
    const elapsedMs = currentTime - device.turnedOnAt;
    const maxMs = maxDurationSec * 1000;
    const remainingMs = Math.max(0, maxMs - elapsedMs);

    elapsedMin = Math.floor(elapsedMs / 60000);
    elapsedSec = Math.floor((elapsedMs % 60000) / 1000);

    remainingMin = Math.ceil(remainingMs / 60000);
    remainingSec = Math.ceil((remainingMs % 60000) / 1000);
  }

  return (
    <>
      {/* Dashboard Preview Card */}
      <TouchableOpacity style={styles.card} onPress={() => setModalVisible(true)} activeOpacity={0.8}>
        <View style={styles.iconContainer}>
          <Image source={require("../assets/images/steam_iron.png")} style={styles.cardImage} />
          <View style={[styles.statusIndicator, isOn ? styles.statusOn : styles.statusOff]} />
        </View>
        <View style={styles.content}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            Iron (Safety)
          </Text>
          <Text style={styles.subtitle}>Iron</Text>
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
                Iron (Safety Device)
              </Text>
              <TouchableOpacity style={styles.headerIconBtn}>
                <Ionicons name="ellipsis-vertical" size={24} color="#1e293b" />
              </TouchableOpacity>
            </View>

            {/* Circle Display */}
            <View style={styles.imageSection}>
              <View style={styles.deviceCircle}>
                <Image source={require("../assets/images/steam_iron.png")} style={styles.deviceImage} />
              </View>
            </View>

            {/* Status Section */}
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

            {/* Controls Section */}
            <View style={styles.controlBlock}>
              <View style={styles.titleRow}>
                <Text style={styles.blockTitle}>Max ON Duration</Text>
                <Text style={styles.sliderValue}>{ironSliderMin} minutes</Text>
              </View>

              {/* Slider Component */}
              <View
                style={styles.sliderTrackContainer}
                onTouchStart={handleSliderTouch}
                onTouchMove={handleSliderTouch}
                onTouchEnd={handleSliderRelease}
              >
                <View style={styles.sliderBaseTrack}>
                  <View
                    style={[
                      styles.sliderActiveTrack,
                      { width: `${((ironSliderMin - 1) / 59) * 100}%` },
                    ]}
                  />
                  <View
                    style={[
                      styles.sliderThumb,
                      { left: `${((ironSliderMin - 1) / 59) * 100}%` },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.elapsedRow}>
                <Text style={styles.elapsedLabel}>Time Elapsed</Text>
                <Text style={styles.elapsedValue}>
                  {isOn ? `${elapsedMin}m ${elapsedSec}s` : "0 min"}
                </Text>
              </View>

              {isOn && (
                <View style={styles.warningBanner}>
                  <Ionicons name="warning-outline" size={20} color="#dc2626" style={{ marginRight: 8 }} />
                  <Text style={styles.warningText}>
                    Auto OFF in {remainingMin} min ({remainingSec}s remaining)
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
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
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
  },
  sliderValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1e293b",
  },
  sliderTrackContainer: {
    height: 40,
    justifyContent: "center",
    marginVertical: 8,
  },
  sliderBaseTrack: {
    height: 6,
    backgroundColor: "#e2e8f0",
    borderRadius: 3,
    position: "relative",
  },
  sliderActiveTrack: {
    height: 6,
    backgroundColor: "#2b5bf4",
    borderRadius: 3,
    position: "absolute",
    left: 0,
    top: 0,
  },
  sliderThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#2b5bf4",
    position: "absolute",
    top: -9,
    marginLeft: -12,
    shadowColor: "#2b5bf4",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  elapsedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  elapsedLabel: {
    fontSize: 14,
    color: "#64748b",
  },
  elapsedValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
  },
  warningBanner: {
    flexDirection: "row",
    backgroundColor: "#fee2e2",
    borderColor: "#fca5a5",
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  warningText: {
    color: "#b91c1c",
    fontWeight: "600",
    fontSize: 14,
  },
});