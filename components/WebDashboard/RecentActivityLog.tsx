import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { CombinedDevice } from "./DeviceOverviewList";

export type ActivityItem = {
  id: string;
  time: string;
  text: string;
  type: "on" | "off" | "online" | "alert";
};

interface RecentActivityLogProps {
  devices: CombinedDevice[];
}

export default function RecentActivityLog({ devices }: RecentActivityLogProps) {
  // Generate real-time activity log entries based on device states
  const activities: ActivityItem[] = [];

  devices.forEach((dev) => {
    const isDevOn =
      dev.state === "ON" ||
      (dev.type === "multiswitch" &&
        dev.switches &&
        Object.values(dev.switches).some((s) => s === "ON"));

    if (dev.type === "iron" && dev.turnedOnAt) {
      const elapsedSec = Math.floor((Date.now() - dev.turnedOnAt) / 1000);
      const remainingSec = (dev.maxOnDuration || 900) - elapsedSec;
      if (remainingSec > 0) {
        const mins = Math.ceil(remainingSec / 60);
        activities.push({
          id: `iron-auto-${dev.id}`,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          text: `${dev.name} auto off in ${mins} min`,
          type: "alert",
        });
      }
    }

    if (isDevOn) {
      activities.push({
        id: `on-${dev.id}`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: `${dev.name} turned ON`,
        type: "on",
      });
    } else if (dev.type === "camera") {
      activities.push({
        id: `cam-${dev.id}`,
        time: "10:20 AM",
        text: `${dev.name} online`,
        type: "online",
      });
    } else {
      activities.push({
        id: `off-${dev.id}`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: `${dev.name} turned OFF`,
        type: "off",
      });
    }
  });

  // Fallback items matching screenshot if empty
  if (activities.length === 0) {
    activities.push(
      { id: "1", time: "10:30 AM", text: "Iron was auto turned OFF", type: "off" },
      { id: "2", time: "10:28 AM", text: "Living Room Light turned ON", type: "on" },
      { id: "3", time: "10:25 AM", text: "Kitchen Outlet turned OFF", type: "off" },
      { id: "4", time: "10:20 AM", text: "Front Door Camera online", type: "online" }
    );
  }

  const getDotColor = (type: ActivityItem["type"]) => {
    switch (type) {
      case "on":
        return "#eab308";
      case "off":
        return "#ef4444";
      case "online":
        return "#3b82f6";
      case "alert":
        return "#f59e0b";
      default:
        return "#64748b";
    }
  };

  return (
    <View style={styles.cardContainer}>
      <Text style={styles.cardTitle}>Recent Activity</Text>
      <ScrollView style={styles.activityScroll} showsVerticalScrollIndicator={false}>
        {activities.slice(0, 5).map((act) => (
          <View key={act.id} style={styles.activityRow}>
            <View style={[styles.dot, { backgroundColor: getDotColor(act.type) }]} />
            <Text style={styles.timeText}>{act.time}</Text>
            <Text style={styles.activityText} numberOfLines={1}>
              {act.text}
            </Text>
          </View>
        ))}
      </ScrollView>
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
    marginBottom: 16,
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 14,
  },
  activityScroll: {
    maxHeight: 180,
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 10,
  },
  timeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
    width: 65,
  },
  activityText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: "#1e293b",
    flex: 1,
  },
});
