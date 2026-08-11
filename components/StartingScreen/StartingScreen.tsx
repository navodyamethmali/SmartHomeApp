import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { onValue, ref } from "firebase/database";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { db } from "../../firebaseConfig";

export default function StartingScreen() {
  const router = useRouter();
  const [loadingText, setLoadingText] = useState("Loading...");
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    // Smooth entry animation for logo and titles
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Connect & listen to Firebase Database at smarthome/floors/floor1/devices
    const devicesRef = ref(db, "smarthome/floors/floor1/devices");
    const unsubscribe = onValue(
      devicesRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setLoadingText("Loading...");
        } else {
          setLoadingText("Loading...");
        }
      },
      (error) => {
        console.log("Firebase connection note:", error);
      }
    );

    // Auto-navigate to main app dashboard after splash/loading presentation
    const timer = setTimeout(() => {
      router.replace("/(tabs)");
    }, 2800);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const handlePressScreen = () => {
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle="dark-content" backgroundColor="#EFF4FE" />

      {/* Decorative gradient overlay styling */}
      <View style={styles.gradientTop} />
      <View style={styles.gradientBottom} />

      <Animated.View
        style={[
          styles.mainContent,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* SmartNest House + Wi-Fi Logo */}
        <View style={styles.logoWrapper}>
          <MaterialCommunityIcons
            name="home-outline"
            size={118}
            color="#2563EB"
            style={styles.houseIcon}
          />
          <View style={styles.wifiIconOverlay}>
            <Ionicons name="wifi" size={44} color="#2563EB" />
          </View>
        </View>

        {/* Main Title */}
        <Text style={styles.titleText}>SmartHome</Text>

        {/* Subtitle */}
        <Text style={styles.subtitleText}>
          {"Smart Home Monitoring\n& Control System"}
        </Text>
      </Animated.View>

      {/* Bottom Loading Indicator */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handlePressScreen}
        style={styles.bottomContainer}
      >
        <ActivityIndicator size="small" color="#3B82F6" style={styles.indicator} />
        <Text style={styles.loadingLabel}>{loadingText}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const { width, height } = Dimensions.get("window");

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#EDF3FF",
    alignItems: "center",
    justifyContent: "space-between",
  },
  gradientTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.45,
    backgroundColor: "#F6F9FF",
  },
  gradientBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.55,
    backgroundColor: "#DCE7FF",
    borderTopLeftRadius: width * 0.4,
    borderTopRightRadius: width * 0.4,
    opacity: 0.6,
  },
  mainContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    marginTop: height * 0.04,
  },
  logoWrapper: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    position: "relative",
  },
  houseIcon: {
    position: "absolute",
  },
  wifiIconOverlay: {
    marginTop: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  titleText: {
    fontSize: 40,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.6,
    marginBottom: 14,
    textAlign: "center",
  },
  subtitleText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#475569",
    textAlign: "center",
    lineHeight: 25,
    letterSpacing: 0.1,
  },
  bottomContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: height * 0.08,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  indicator: {
    marginBottom: 12,
    transform: [{ scale: 1.15 }],
  },
  loadingLabel: {
    fontSize: 15,
    fontWeight: "500",
    color: "#475569",
    letterSpacing: 0.2,
  },
});
