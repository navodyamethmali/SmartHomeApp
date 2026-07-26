import React, { useState } from "react";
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

export default function OutletCard({ floorId, device }: { floorId: string; device: any }) {
  const [modalVisible, setModalVisible] = useState(false);
  const isOn = device.state === "ON";

  const togglePower = (targetState: "ON" | "OFF") => {
    const deviceRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}`);
    update(deviceRef, { state: targetState });
  };

  const deviceName = device.id === "outlet1" ? "Main Power Outlet" : "Bedroom Outlet";

  // Simulated metrics for energy meter
  const powerVal = isOn ? 120 : 0;
  const currentVal = isOn ? 0.52 : 0.0;
  const voltageVal = isOn ? 230 : 0;
  const energyKwh = isOn ? 1.45 : 1.38;

  return (
    <>
      {/* Dashboard Preview Card */}
      <TouchableOpacity style={styles.card} onPress={() => setModalVisible(true)} activeOpacity={0.8}>
        <View style={styles.iconContainer}>
          <Image source={require("../assets/images/smart_outlet.png")} style={styles.cardImage} />
          <View style={[styles.statusIndicator, isOn ? styles.statusOn : styles.statusOff]} />
        </View>
        <View style={styles.content}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {deviceName}
          </Text>
          <Text style={styles.subtitle}>Outlet</Text>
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
                <Image source={require("../assets/images/smart_outlet.png")} style={styles.deviceImage} />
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

            {/* Energy statistics grid */}
            <View style={styles.controlBlock}>
              <Text style={styles.blockTitle}>Energy Metering</Text>
              <View style={styles.gridContainer}>
                <View style={styles.gridItem}>
                  <Ionicons name="flash-outline" size={24} color="#3b82f6" />
                  <Text style={styles.gridLabel}>Current Power</Text>
                  <Text style={styles.gridValue}>{powerVal} W</Text>
                </View>
                <View style={styles.gridItem}>
                  <Ionicons name="analytics-outline" size={24} color="#10b981" />
                  <Text style={styles.gridLabel}>Daily Usage</Text>
                  <Text style={styles.gridValue}>{energyKwh} kWh</Text>
                </View>
                <View style={styles.gridItem}>
                  <Ionicons name="speedometer-outline" size={24} color="#f59e0b" />
                  <Text style={styles.gridLabel}>Voltage</Text>
                  <Text style={styles.gridValue}>{voltageVal} V</Text>
                </View>
                <View style={styles.gridItem}>
                  <Ionicons name="pulse-outline" size={24} color="#8b5cf6" />
                  <Text style={styles.gridLabel}>Current</Text>
                  <Text style={styles.gridValue}>{currentVal} A</Text>
                </View>
              </View>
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
  blockTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 16,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  gridItem: {
    width: "48%",
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    padding: 16,
    marginBottom: 12,
    alignItems: "center",
  },
  gridLabel: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 8,
    marginBottom: 2,
  },
  gridValue: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1e293b",
  },
});