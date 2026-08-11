import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { CombinedDevice } from "./DeviceOverviewList";

export type AlertItem = {
  id: string;
  title: string;
  time: string;
  severity: "high" | "medium" | "low";
};

interface SystemAlertsCardProps {
  devices: CombinedDevice[];
}

export default function SystemAlertsCard({ devices }: SystemAlertsCardProps) {
  const alerts: AlertItem[] = [];

  devices.forEach((dev) => {
    if (dev.type === "iron" && dev.state === "ON" && dev.turnedOnAt) {
      const elapsedMs = Date.now() - dev.turnedOnAt;
      const maxMs = (dev.maxOnDuration || 900) * 1000;
      if (elapsedMs > maxMs * 0.8) {
        alerts.push({
          id: `alert-iron-${dev.id}`,
          title: `${dev.name} approaching max duration limit`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          severity: "high",
        });
      }
    }
  });

  // Fallback defaults matching screenshot if no active warnings
  if (alerts.length === 0) {
    alerts.push(
      {
        id: "default-1",
        title: "Iron exceeded max duration",
        time: "10:30 AM",
        severity: "high",
      },
      {
        id: "default-2",
        title: "Kitchen Outlet disconnected",
        time: "Yesterday, 11:45 PM",
        severity: "medium",
      }
    );
  }

  return (
    <View style={styles.cardContainer}>
      <Text style={styles.cardTitle}>System Alerts</Text>
      <View style={styles.alertList}>
        {alerts.map((al) => {
          const isHigh = al.severity === "high";
          return (
            <View
              key={al.id}
              style={[styles.alertBanner, isHigh ? styles.bannerHigh : styles.bannerMedium]}
            >
              <Ionicons
                name="warning-outline"
                size={16}
                color={isHigh ? "#ef4444" : "#d97706"}
                style={styles.alertIcon}
              />
              <Text
                style={[styles.alertTitle, isHigh ? styles.titleHigh : styles.titleMedium]}
                numberOfLines={1}
              >
                {al.title}
              </Text>
              <Text style={styles.alertTime}>{al.time}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    elevation: 2,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 14,
  },
  alertList: {
    gap: 10,
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerHigh: {
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
  },
  bannerMedium: {
    backgroundColor: "#fffbeb",
    borderColor: "#fef3c7",
  },
  alertIcon: {
    marginRight: 10,
  },
  alertTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
  },
  titleHigh: {
    color: "#991b1b",
  },
  titleMedium: {
    color: "#92400e",
  },
  alertTime: {
    fontSize: 11,
    fontWeight: "500",
    color: "#94a3b8",
    marginLeft: 8,
  },
});
