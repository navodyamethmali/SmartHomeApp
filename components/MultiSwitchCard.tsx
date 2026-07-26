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

export default function MultiSwitchCard({ floorId, device }: { floorId: string; device: any }) {
  const [modalVisible, setModalVisible] = useState(false);
  const switches = device.switches || {};
  const activeCount = Object.values(switches).filter((v) => v === "ON").length;
  const totalCount = Object.keys(switches).length;
  const isOn = activeCount > 0;

  const toggleSwitchKey = (key: string, val: string) => {
    const switchRef = ref(db, `smarthome/floors/${floorId}/devices/${device.id}/switches`);
    update(switchRef, { [key]: val === "ON" ? "OFF" : "ON" });
  };

  const deviceName = "Living Room Switches";

  return (
    <>
      {/* Dashboard Preview Card */}
      <TouchableOpacity style={styles.card} onPress={() => setModalVisible(true)} activeOpacity={0.8}>
        <View style={styles.iconContainer}>
          <Image source={require("../assets/images/smart_switch.png")} style={styles.cardImage} />
          <View style={[styles.statusIndicator, isOn ? styles.statusOn : styles.statusOff]} />
        </View>
        <View style={styles.content}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {deviceName}
          </Text>
          <Text style={styles.subtitle}>Multi-Switch</Text>
          <View style={styles.footer}>
            <Text style={[styles.statusText, isOn ? styles.textOn : styles.textOff]}>
              {activeCount}/{totalCount} Active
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
                <Image source={require("../assets/images/smart_switch.png")} style={styles.deviceImage} />
              </View>
            </View>

            {/* Switches List Section */}
            <View style={styles.controlBlock}>
              <Text style={styles.blockTitle}>Individual Switches</Text>
              {Object.keys(switches).map((key) => {
                const active = switches[key] === "ON";
                return (
                  <View key={key} style={styles.switchRow}>
                    <Text style={styles.switchRowLabel}>Switch {key.toUpperCase()}</Text>
                    <View style={styles.miniToggleContainer}>
                      <TouchableOpacity
                        style={[styles.miniToggleBtn, active && styles.miniToggleBtnActive]}
                        onPress={() => toggleSwitchKey(key, switches[key])}
                      >
                        <Text style={[styles.miniToggleText, active && styles.miniToggleTextActive]}>ON</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.miniToggleBtn, !active && styles.miniToggleBtnActiveOff]}
                        onPress={() => toggleSwitchKey(key, switches[key])}
                      >
                        <Text style={[styles.miniToggleText, !active && styles.miniToggleTextActive]}>OFF</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  switchRowLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#475569",
  },
  miniToggleContainer: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 10,
    padding: 2,
    width: 110,
  },
  miniToggleBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  miniToggleBtnActive: {
    backgroundColor: "#2b5bf4",
  },
  miniToggleBtnActiveOff: {
    backgroundColor: "#e2e8f0",
  },
  miniToggleText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748b",
  },
  miniToggleTextActive: {
    color: "#fff",
  },
});