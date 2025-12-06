import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Avatar } from "@/components/Avatar";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { Player, User } from "@shared/schema";

interface PlayerCardProps {
  player: Player & { user: User };
  isHost?: boolean;
  isCurrentUser?: boolean;
  onPress?: () => void;
  showReady?: boolean;
  selected?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PlayerCard({
  player,
  isHost = false,
  isCurrentUser = false,
  onPress,
  showReady = true,
  selected = false,
}: PlayerCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (onPress) {
      scale.value = withSpring(0.96);
    }
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={!onPress}
      style={[
        styles.container,
        {
          backgroundColor: theme.backgroundDefault,
          borderColor: selected ? theme.primary : "transparent",
          borderWidth: selected ? 2 : 0,
        },
        animatedStyle,
      ]}
    >
      <Avatar
        size={44}
        avatarIndex={player.user.avatarIndex}
        imageUrl={player.user.tiktokAvatarUrl}
        showCrown={isHost}
      />
      <View style={styles.info}>
        <ThemedText type="body" style={styles.name}>
          {player.user.displayName}
          {isCurrentUser ? " (You)" : ""}
        </ThemedText>
        {showReady ? (
          <View style={styles.statusRow}>
            {player.isReady ? (
              <View style={[styles.readyBadge, { backgroundColor: theme.success }]}>
                <Feather name="check" size={12} color="#FFFFFF" />
                <ThemedText type="small" style={styles.readyText}>
                  Ready
                </ThemedText>
              </View>
            ) : (
              <ThemedText type="small" style={{ color: theme.textTertiary }}>
                Waiting...
              </ThemedText>
            )}
          </View>
        ) : null}
      </View>
      <ThemedText type="h4" style={{ color: theme.primary }}>
        {player.score}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  info: {
    flex: 1,
  },
  name: {
    fontWeight: "500",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.xs,
  },
  readyBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  readyText: {
    color: "#FFFFFF",
    fontSize: 11,
  },
});
