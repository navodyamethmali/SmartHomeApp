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
import { Ionicons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

export default function CameraCard({ floorId, device }: { floorId: string; device: any }) {
  const [modalVisible, setModalVisible] = useState(false);
  const [cameraSnapshotKey, setCameraSnapshotKey] = useState(0);

  const deviceName = device.id === "camera1" ? "Front Yard Camera" : "Backyard Camera";
  const snapshotUrl = `${device.snapshotUrl}?key=${cameraSnapshotKey}`;

  return (
    <>
      {/* Dashboard Preview Card */}
      <TouchableOpacity style={styles.card} onPress={() => setModalVisible(true)} activeOpacity={0.8}>
        <View style={styles.iconContainer}>
          <Image source={require("../assets/images/security_camera.png")} style={styles.cardImage} />
          <View style={styles.statusIndicator} />
        </View>
        <View style={styles.content}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {deviceName}
          </Text>
          <Text style={styles.subtitle}>Camera</Text>
          <View style={styles.footer}>
            <Text style={styles.statusText}>Online</Text>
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
                <Image source={require("../assets/images/security_camera.png")} style={styles.deviceImage} />
              </View>
            </View>

            {/* Camera Preview block */}
            <View style={styles.controlBlock}>
              <View style={styles.titleRow}>
                <Text style={styles.blockTitle}>Live Preview</Text>
                <TouchableOpacity
                  onPress={() => setCameraSnapshotKey((k) => k + 1)}
                  style={styles.refreshBtn}
                >
                  <Ionicons name="refresh-outline" size={18} color="#2b5bf4" />
                  <Text style={styles.refreshBtnText}>Refresh</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.cameraFrame}>
                <Image source={{ uri: snapshotUrl }} style={styles.cameraSnapshot} />
                <View style={styles.cameraBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              </View>

              <View style={styles.cameraControlsRow}>
                <TouchableOpacity style={styles.cameraControlAction} onPress={() => alert("Recording started")}>
                  <Ionicons name="videocam-outline" size={20} color="#1e293b" />
                  <Text style={styles.cameraControlActionText}>Record</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cameraControlAction} onPress={() => alert("Snapshot saved")}>
                  <Ionicons name="camera-outline" size={20} color="#1e293b" />
                  <Text style={styles.cameraControlActionText}>Capture</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cameraControlAction} onPress={() => alert("Motion Settings Opened")}>
                  <Ionicons name="shield-checkmark-outline" size={20} color="#1e293b" />
                  <Text style={styles.cameraControlActionText}>Detection</Text>
                </TouchableOpacity>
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
    backgroundColor: "#16a34a",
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
    color: "#16a34a",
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
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#eff6ff",
  },
  refreshBtnText: {
    fontSize: 13,
    color: "#2b5bf4",
    fontWeight: "600",
    marginLeft: 4,
  },
  cameraFrame: {
    width: "100%",
    height: 200,
    borderRadius: 16,
    backgroundColor: "#000",
    overflow: "hidden",
    position: "relative",
  },
  cameraSnapshot: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  cameraBadge: {
    flexDirection: "row",
    alignItems: "center",
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ef4444",
    marginRight: 6,
  },
  liveText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
  cameraControlsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  cameraControlAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginHorizontal: 4,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
  },
  cameraControlActionText: {
    fontSize: 12,
    color: "#1e293b",
    fontWeight: "600",
    marginLeft: 6,
  },
});