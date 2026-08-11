import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export type WebTab = "dashboard" | "devices" | "logs" | "alerts" | "settings";

interface SidebarProps {
  activeTab: WebTab;
  onSelectTab: (tab: WebTab) => void;
  alertsCount?: number;
}

export default function Sidebar({ activeTab, onSelectTab, alertsCount = 0 }: SidebarProps) {
  const navItems: Array<{ id: WebTab; label: string; icon: string }> = [
    { id: "dashboard", label: "Dashboard", icon: "grid-outline" },
    { id: "devices", label: "Devices", icon: "hardware-chip-outline" },
    { id: "logs", label: "Logs", icon: "document-text-outline" },
    { id: "alerts", label: "Alerts", icon: "notifications-outline" },
    { id: "settings", label: "Settings", icon: "settings-outline" },
  ];

  return (
    <View style={styles.sidebar}>
      {/* Brand Header */}
      <View style={styles.brandContainer}>
        <View style={styles.brandLogoIcon}>
          <Ionicons name="home-outline" size={26} color="#3b82f6" style={styles.houseOutline} />
          <Ionicons name="wifi" size={12} color="#3b82f6" style={styles.wifiInner} />
        </View>
        <View style={styles.brandTextWrapper}>
          <Text style={styles.brandTitle}>SmartHome</Text>
          <Text style={styles.brandSubtitle}>Hardware Simulator</Text>
        </View>
      </View>

      {/* Nav Menu Items */}
      <View style={styles.navMenu}>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.navItem, isActive && styles.navItemActive]}
              onPress={() => onSelectTab(item.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={(isActive ? item.icon.replace("-outline", "") : item.icon) as any}
                size={20}
                color={isActive ? "#ffffff" : "#94a3b8"}
                style={styles.navIcon}
              />
              <Text style={[styles.navLabel, isActive && styles.navLabelActive]}>
                {item.label}
              </Text>

              {item.id === "alerts" && alertsCount > 0 && (
                <View style={styles.alertBadge}>
                  <Text style={styles.alertBadgeText}>{alertsCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 240,
    backgroundColor: "#0b1329",
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    height: "100%",
  },
  brandContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 32,
    paddingHorizontal: 8,
  },
  brandLogoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#111c38",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    position: "relative",
  },
  houseOutline: {
    position: "absolute",
  },
  wifiInner: {
    marginTop: 4,
  },
  brandTextWrapper: {
    flex: 1,
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
    letterSpacing: 0.2,
  },
  brandSubtitle: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 1,
    fontWeight: "500",
  },
  navMenu: {
    gap: 6,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  navItemActive: {
    backgroundColor: "#2563eb",
  },
  navIcon: {
    marginRight: 14,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#94a3b8",
    flex: 1,
  },
  navLabelActive: {
    color: "#ffffff",
    fontWeight: "600",
  },
  alertBadge: {
    backgroundColor: "#ef4444",
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  alertBadgeText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
});
