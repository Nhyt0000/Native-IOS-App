import React from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius } from "@/constants/theme";

const AVATAR_COLORS = [
  "#8B5CF6",
  "#3B82F6",
  "#EC4899",
  "#10B981",
  "#F59E0B",
  "#EF4444",
];

interface AvatarProps {
  size?: number;
  avatarIndex?: number;
  imageUrl?: string | null;
  showCrown?: boolean;
}

export function Avatar({ size = 48, avatarIndex = 0, imageUrl, showCrown = false }: AvatarProps) {
  const { theme } = useTheme();
  const backgroundColor = AVATAR_COLORS[avatarIndex % AVATAR_COLORS.length];

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={[styles.image, { width: size, height: size, borderRadius: size / 2 }]}
          contentFit="cover"
        />
      ) : (
        <View
          style={[
            styles.placeholder,
            { width: size, height: size, borderRadius: size / 2, backgroundColor },
          ]}
        >
          <Feather name="user" size={size * 0.5} color="#FFFFFF" />
        </View>
      )}
      {showCrown ? (
        <View style={[styles.crown, { backgroundColor: theme.gold }]}>
          <Feather name="award" size={12} color="#000000" />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "relative",
  },
  image: {
    backgroundColor: "#374151",
  },
  placeholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  crown: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
