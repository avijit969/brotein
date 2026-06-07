import React from "react";
import { View, ViewProps, StyleSheet } from "react-native";

interface GlassCardProps extends ViewProps {
  children: React.ReactNode;
  intensity?: "light" | "medium" | "dark";
}

export function GlassCard({ children, style, intensity = "medium", ...props }: GlassCardProps) {
  const getBgStyle = () => {
    switch (intensity) {
      case "light":
        return styles.bgLight;
      case "dark":
        return styles.bgDark;
      case "medium":
      default:
        return styles.bgMedium;
    }
  };

  return (
    <View
      style={[styles.card, getBgStyle(), style]}
      {...props}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
    overflow: "hidden",
  },
  bgLight: {
    backgroundColor: "rgba(30, 30, 30, 0.4)",
  },
  bgMedium: {
    backgroundColor: "rgba(20, 20, 20, 0.65)",
  },
  bgDark: {
    backgroundColor: "rgba(10, 10, 10, 0.85)",
  },
});
