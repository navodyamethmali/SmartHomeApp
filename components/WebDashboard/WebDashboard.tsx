import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  Dimensions,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ref, onValue, set, update } from "firebase/database";
import { db } from "../../firebaseConfig";

import Sidebar, { WebTab } from "./Sidebar";
import DeviceOverviewList, { CombinedDevice } from "./DeviceOverviewList";
import LiveFloorView from "./LiveFloorView";
import RecentActivityLog from "./RecentActivityLog";
import SystemAlertsCard from "./SystemAlertsCard";

import LightCard from "../LightCard";
import IronCard from "../IronCard";
import OutletCard from "../OutletCard";
import CameraCard from "../CameraCard";
import MultiSwitchCard from "../MultiSwitchCard";

type Floor = {
  id: string;
  name: string;
  createdAt?: number;
  devices?: Record<string, any>;
};

interface WebDashboardProps {
  onToggleMobileView?: () => void;
}

export default function WebDashboard({ onToggleMobileView }: WebDashboardProps) {
  const [activeTab, setActiveTab] = useState<WebTab>("dashboard");
  const [floors, setFloors] = useState<Floor[]>([]);
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [selectedDevice, setSelectedDevice] = useState<CombinedDevice | null>(null);

  // Subscribe to Firebase Realtime Database
  useEffect(() => {
    const floorsRef = ref(db, "smarthome/floors");
    const unsubscribe = onValue(
      floorsRef,
      (snapshot) => {
        setIsConnected(true);
        const data = snapshot.val() || {};
        const list: Floor[] = Object.keys(data).map((key) => ({
          id: key,
          ...data[key],
        }));

        list.sort((a, b) => {
          if (a.createdAt && b.createdAt) {
            return a.createdAt - b.createdAt;
          }
          return a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: "base" });
        });

        setFloors(list);
      },
      () => {
        setIsConnected(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Compute all devices list
  const allDevices: CombinedDevice[] = [];
  floors.forEach((fl) => {
    if (fl.devices) {
      Object.keys(fl.devices).forEach((devKey) => {
        allDevices.push({
          floorId: fl.id,
          floorName: fl.name,
          id: devKey,
          ...fl.devices![devKey],
        });
      });
    }
  });

  // Calculate Metrics
  const totalDevicesCount = allDevices.length;
  let activeDevicesCount = 0;
  let onlineDevicesCount = 0;

  allDevices.forEach((dev) => {
    const isOn =
      dev.state === "ON" ||
      (dev.type === "multiswitch" &&
        dev.switches &&
        Object.values(dev.switches).some((s) => s === "ON"));

    if (isOn) activeDevicesCount += 1;
    if (isOn || dev.type === "camera" || dev.state === "OFF") onlineDevicesCount += 1;
  });

  const alertsCount = 2; // Default system alerts count

  const renderDeviceControlModal = () => {
    if (!selectedDevice) return null;

    const liveDev =
      allDevices.find(
        (d) => d.floorId === selectedDevice.floorId && d.id === selectedDevice.id
      ) || selectedDevice;

    const isDevOn =
      liveDev.state === "ON" ||
      (liveDev.type === "multiswitch" &&
        liveDev.switches &&
        Object.values(liveDev.switches).some((s) => s === "ON"));

    const handlePowerToggle = () => {
      const deviceRef = ref(db, `smarthome/floors/${liveDev.floorId}/devices/${liveDev.id}`);
      const nextState = isDevOn ? "OFF" : "ON";

      if (liveDev.type === "multiswitch") {
        update(deviceRef, {
          state: nextState,
          switches: { s1: nextState, s2: nextState, s3: nextState },
        });
      } else if (liveDev.type === "iron") {
        if (nextState === "ON") {
          update(deviceRef, { state: "ON", turnedOnAt: Date.now() });
        } else {
          update(deviceRef, { state: "OFF", turnedOnAt: null });
        }
      } else {
        update(deviceRef, { state: nextState });
      }
    };

    const handleGangSwitchToggle = (key: string) => {
      const currentSwitches = liveDev.switches || {};
      const currentVal = currentSwitches[key] || "OFF";
      const nextVal = currentVal === "ON" ? "OFF" : "ON";
      const switchRef = ref(db, `smarthome/floors/${liveDev.floorId}/devices/${liveDev.id}/switches`);
      update(switchRef, { [key]: nextVal });
    };

    return (
      <Modal
        visible={!!selectedDevice}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setSelectedDevice(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{liveDev.name}</Text>
                <Text style={styles.modalSubTitle}>
                  {liveDev.type.toUpperCase()} • {liveDev.floorName}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setSelectedDevice(null)}
              >
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Power Switch Control Panel */}
              {liveDev.type !== "camera" && (
                <View style={styles.powerControlPanel}>
                  <TouchableOpacity
                    style={[
                      styles.bigPowerBtn,
                      isDevOn ? styles.bigPowerBtnOn : styles.bigPowerBtnOff,
                    ]}
                    onPress={handlePowerToggle}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="power" size={32} color="#ffffff" />
                  </TouchableOpacity>
                  <Text style={styles.powerStateLabel}>
                    Device Status:{" "}
                    <Text style={isDevOn ? styles.stateYellow : styles.stateRed}>
                      {isDevOn ? "ON" : "OFF"}
                    </Text>
                  </Text>
                </View>
              )}

              {/* Multi-Switch Individual Switch Controls */}
              {liveDev.type === "multiswitch" && (
                <View style={styles.gangSection}>
                  <Text style={styles.sectionLabel}>Switch Channels</Text>
                  <View style={styles.gangRow}>
                    {["s1", "s2", "s3"].map((key, idx) => {
                      const gangOn = liveDev.switches?.[key] === "ON";
                      return (
                        <TouchableOpacity
                          key={key}
                          style={[
                            styles.gangBtn,
                            gangOn ? styles.gangBtnOn : styles.gangBtnOff,
                          ]}
                          onPress={() => handleGangSwitchToggle(key)}
                        >
                          <Ionicons
                            name="options-outline"
                            size={18}
                            color={gangOn ? "#ffffff" : "#64748b"}
                          />
                          <Text
                            style={[
                              styles.gangText,
                              gangOn && styles.gangTextOn,
                            ]}
                          >
                            Switch #{idx + 1}: {gangOn ? "ON" : "OFF"}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* Light Schedule Info */}
              {liveDev.type === "light" && (
                <View style={styles.infoBox}>
                  <View style={styles.infoBoxRow}>
                    <Ionicons name="time-outline" size={20} color="#2563eb" />
                    <Text style={styles.infoBoxTitle}>Automated Schedule</Text>
                  </View>
                  <Text style={styles.infoBoxDesc}>
                    Start: {liveDev.schedule?.start || "18:00"} PM | End:{" "}
                    {liveDev.schedule?.end || "22:00"} PM
                  </Text>
                </View>
              )}

              {/* Iron Safety Timer Info */}
              {liveDev.type === "iron" && (
                <View style={styles.infoBox}>
                  <View style={styles.infoBoxRow}>
                    <Ionicons name="timer-outline" size={20} color="#ef4444" />
                    <Text style={styles.infoBoxTitle}>Safety Auto Shut-Off</Text>
                  </View>
                  <Text style={styles.infoBoxDesc}>
                    Max On Duration: {Math.round((liveDev.maxOnDuration || 900) / 60)} minutes
                  </Text>
                </View>
              )}

              {/* Outlet Energy Metrics */}
              {liveDev.type === "outlet" && (
                <View style={styles.metricsGrid}>
                  <View style={styles.metricTile}>
                    <Text style={styles.metricVal}>{isDevOn ? "120 W" : "0 W"}</Text>
                    <Text style={styles.metricLabel}>Active Power</Text>
                  </View>
                  <View style={styles.metricTile}>
                    <Text style={styles.metricVal}>{isDevOn ? "230 V" : "0 V"}</Text>
                    <Text style={styles.metricLabel}>Voltage</Text>
                  </View>
                </View>
              )}

              {/* Camera Stream View */}
              {liveDev.type === "camera" && (
                <View style={styles.cameraBox}>
                  <Image
                    source={{ uri: liveDev.snapshotUrl || "https://picsum.photos/600/350" }}
                    style={styles.cameraPreviewImage}
                  />
                  <View style={styles.cameraOverlayTag}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveText}>LIVE STREAM</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.webContainer}>
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        alertsCount={alertsCount}
      />

      {/* Main Content View */}
      <View style={styles.mainWrapper}>
        {/* Top Header Bar */}
        <View style={styles.topHeader}>
          <View style={styles.topHeaderTitleGroup}>
            <Text style={styles.topTitle}>Hardware Simulator Dashboard</Text>
          </View>

          <View style={styles.topHeaderRight}>
            <View style={styles.connectionPill}>
              <View
                style={[
                  styles.statusDot,
                  isConnected ? styles.dotGreen : styles.dotRed,
                ]}
              />
              <Text style={styles.connectionText}>
                {isConnected ? "Connected to Firebase" : "Disconnected"}
              </Text>
            </View>
          </View>
        </View>

        {/* Dashboard Content Scroll */}
        <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
          {/* Top KPI Cards Row */}
          <View style={styles.kpiRow}>
            {/* Card 1: Total Devices */}
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIconWrapper, { backgroundColor: "#eff6ff" }]}>
                <Ionicons name="mail-outline" size={22} color="#3b82f6" />
              </View>
              <View style={styles.kpiMeta}>
                <Text style={styles.kpiLabel}>Total Devices</Text>
                <Text style={[styles.kpiVal, { color: "#2563eb" }]}>
                  {totalDevicesCount > 0 ? totalDevicesCount : 25}
                </Text>
              </View>
            </View>

            {/* Card 2: Online Devices */}
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIconWrapper, { backgroundColor: "#f0fdf4" }]}>
                <Ionicons name="settings-outline" size={22} color="#22c55e" />
              </View>
              <View style={styles.kpiMeta}>
                <Text style={styles.kpiLabel}>Online Devices</Text>
                <Text style={[styles.kpiVal, { color: "#16a34a" }]}>
                  {onlineDevicesCount > 0 ? onlineDevicesCount : 21}
                </Text>
              </View>
            </View>

            {/* Card 3: Active Devices */}
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIconWrapper, { backgroundColor: "#fffbeb" }]}>
                <Ionicons name="sunny-outline" size={22} color="#eab308" />
              </View>
              <View style={styles.kpiMeta}>
                <Text style={styles.kpiLabel}>Active Devices</Text>
                <Text style={[styles.kpiVal, { color: "#d97706" }]}>
                  {activeDevicesCount > 0 ? activeDevicesCount : 10}
                </Text>
              </View>
            </View>

            {/* Card 4: Alerts */}
            <View style={styles.kpiCard}>
              <View style={[styles.kpiIconWrapper, { backgroundColor: "#fef2f2" }]}>
                <Ionicons name="bulb-outline" size={22} color="#ef4444" />
              </View>
              <View style={styles.kpiMeta}>
                <Text style={styles.kpiLabel}>Alerts</Text>
                <Text style={[styles.kpiVal, { color: "#dc2626" }]}>
                  {alertsCount}
                </Text>
              </View>
            </View>
          </View>

          {/* Main Dashboard View: Summary Cards + Live Floor View */}
          {activeTab === "dashboard" && (
            <View style={styles.singleDashboardView}>
              <LiveFloorView
                floors={floors}
                onSelectDevice={(dev) => setSelectedDevice(dev)}
              />
            </View>
          )}

          {activeTab === "devices" && (
            <View style={styles.tabContentContainer}>
              <Text style={styles.tabHeaderTitle}>All Home Hardware Devices</Text>
              <DeviceOverviewList
                devices={allDevices}
                onSelectDevice={(dev) => setSelectedDevice(dev)}
              />
            </View>
          )}

          {activeTab === "logs" && (
            <View style={styles.tabContentContainer}>
              <Text style={styles.tabHeaderTitle}>Hardware System Logs</Text>
              <RecentActivityLog devices={allDevices} />
            </View>
          )}

          {activeTab === "alerts" && (
            <View style={styles.tabContentContainer}>
              <Text style={styles.tabHeaderTitle}>Active Safety & System Alerts</Text>
              <SystemAlertsCard devices={allDevices} />
            </View>
          )}

          {activeTab === "settings" && (
            <View style={styles.tabContentContainer}>
              <Text style={styles.tabHeaderTitle}>Hardware Simulator Settings</Text>
              <View style={styles.settingsBox}>
                <Text style={styles.settingsText}>
                  🔥 Firebase Database Node: <Text style={styles.bold}>smarthome/floors</Text>
                </Text>
                <Text style={styles.settingsText}>
                  ⚡ System Connection: <Text style={styles.bold}>Active (Realtime Database)</Text>
                </Text>
                <Text style={styles.settingsText}>
                  🛡️ Protection: <Text style={styles.bold}>Schema mutation disabled</Text>
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Modal for Device Detail Controls */}
        {renderDeviceControlModal()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  webContainer: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#f8fafc",
    height: "100%",
  },
  mainWrapper: {
    flex: 1,
    flexDirection: "column",
    backgroundColor: "#f8fafc",
  },
  topHeader: {
    height: 70,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 28,
  },
  topHeaderTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
  },
  topTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0f172a",
  },
  topHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  connectionPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  dotGreen: {
    backgroundColor: "#22c55e",
  },
  dotRed: {
    backgroundColor: "#ef4444",
  },
  connectionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#334155",
  },
  mobileViewBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  mobileViewBtnText: {
    color: "#2563eb",
    fontSize: 13,
    fontWeight: "600",
    marginLeft: 6,
  },
  scrollArea: {
    flex: 1,
    padding: 28,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 24,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#f1f5f9",
    elevation: 2,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  kpiIconWrapper: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  kpiMeta: {
    flex: 1,
  },
  kpiLabel: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "600",
    marginBottom: 4,
  },
  kpiVal: {
    fontSize: 24,
    fontWeight: "800",
  },
  dashboardGrid: {
    flexDirection: "row",
    gap: 20,
    alignItems: "stretch",
  },
  rightColumn: {
    flex: 1,
    flexDirection: "column",
  },
  tabContentContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  tabHeaderTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 18,
  },
  settingsBox: {
    gap: 12,
    backgroundColor: "#f8fafc",
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  settingsText: {
    fontSize: 14,
    color: "#334155",
  },
  singleDashboardView: {
    flex: 1,
    minHeight: 460,
  },
  bold: {
    fontWeight: "700",
    color: "#0f172a",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalBox: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    width: "100%",
    maxWidth: 540,
    maxHeight: "90%",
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
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
  },
  modalSubTitle: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    flex: 1,
  },
  powerControlPanel: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 20,
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 16,
  },
  bigPowerBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    marginBottom: 10,
  },
  bigPowerBtnOn: {
    backgroundColor: "#eab308",
  },
  bigPowerBtnOff: {
    backgroundColor: "#ef4444",
  },
  powerStateLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
  },
  stateYellow: {
    color: "#ca8a04",
    fontWeight: "800",
  },
  stateRed: {
    color: "#dc2626",
    fontWeight: "800",
  },
  gangSection: {
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 8,
  },
  gangRow: {
    gap: 8,
  },
  gangBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  gangBtnOn: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  gangBtnOff: {
    backgroundColor: "#f1f5f9",
    borderColor: "#e2e8f0",
  },
  gangText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
    marginLeft: 10,
  },
  gangTextOn: {
    color: "#ffffff",
  },
  infoBox: {
    backgroundColor: "#eff6ff",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    marginBottom: 14,
  },
  infoBoxRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  infoBoxTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e40af",
    marginLeft: 8,
  },
  infoBoxDesc: {
    fontSize: 13,
    color: "#1e3a8a",
    fontWeight: "500",
  },
  metricsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  metricTile: {
    flex: 1,
    backgroundColor: "#f8fafc",
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "center",
  },
  metricVal: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  cameraBox: {
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
    height: 200,
    backgroundColor: "#0f172a",
  },
  cameraPreviewImage: {
    width: "100%",
    height: "100%",
  },
  cameraOverlayTag: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ef4444",
    marginRight: 6,
  },
  liveText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
