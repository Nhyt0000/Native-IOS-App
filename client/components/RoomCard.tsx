import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Room } from "@shared/schema";

interface RoomCardProps {
  room: Room;
  onPress: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function RoomCard({ room, onPress }: RoomCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const gameModeLabel = {
    user_videos: "User Videos",
    public_videos: "Public Videos",
    tiktok_mode: "TikTok Mode",
  }[room.gameMode] || room.gameMode;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.container,
        { backgroundColor: theme.backgroundDefault },
        animatedStyle,
      ]}
    >
      <View style={styles.header}>
        <ThemedText type="h4" numberOfLines={1} style={styles.name}>
          {room.name}
        </ThemedText>
        <View style={[styles.codeBadge, { backgroundColor: theme.primary }]}>
          <ThemedText type="small" style={styles.codeText}>
            {room.code}
          </ThemedText>
        </View>
      </View>
      
      <View style={styles.details}>
        <View style={styles.detailItem}>
          <Feather name="users" size={14} color={theme.textSecondary} />
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {room.maxPlayers} max
          </ThemedText>
        </View>
        <View style={styles.detailItem}>
          <Feather name="play-circle" size={14} color={theme.textSecondary} />
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {room.roundCount} rounds
          </ThemedText>
        </View>
        <View style={styles.detailItem}>
          <Feather name="tag" size={14} color={theme.textSecondary} />
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            {gameModeLabel}
          </ThemedText>
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  name: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  codeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  codeText: {
    color: "#FFFFFF",
    fontWeight: "600",
    letterSpacing: 1,
  },
  details: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
