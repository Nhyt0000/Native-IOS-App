import React, { useEffect } from "react";
import { View, StyleSheet, FlatList, Share, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useGame } from "@/contexts/GameContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function ScoreboardScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { room, players, leaveRoom } = useGame();

  const trophyScale = useSharedValue(0);
  const podiumOpacity = useSharedValue(0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    trophyScale.value = withDelay(300, withSpring(1, { damping: 10 }));
    podiumOpacity.value = withDelay(500, withSpring(1));
  }, []);

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const winner = sortedPlayers[0];
  const second = sortedPlayers[1];
  const third = sortedPlayers[2];
  const rest = sortedPlayers.slice(3);

  const trophyStyle = useAnimatedStyle(() => ({
    transform: [{ scale: trophyScale.value }],
  }));

  const podiumStyle = useAnimatedStyle(() => ({
    opacity: podiumOpacity.value,
  }));

  const handleShare = async () => {
    if (!room || !winner) return;
    try {
      await Share.share({
        message: `I just played PartyGuess! ${winner.user.displayName} won with ${winner.score} points!`,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handlePlayAgain = async () => {
    await leaveRoom();
    navigation.reset({
      index: 0,
      routes: [{ name: "Main" }],
    });
  };

  const handleClose = async () => {
    await leaveRoom();
    navigation.reset({
      index: 0,
      routes: [{ name: "Main" }],
    });
  };

  const getMedalColor = (position: number) => {
    switch (position) {
      case 0:
        return theme.gold;
      case 1:
        return theme.silver;
      case 2:
        return theme.bronze;
      default:
        return theme.textSecondary;
    }
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <ThemedText type="h2">Game Over</ThemedText>
        <Pressable
          onPress={handleClose}
          style={({ pressed }) => [
            styles.closeButton,
            { backgroundColor: theme.backgroundDefault },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Feather name="x" size={20} color={theme.text} />
        </Pressable>
      </View>

      {winner ? (
        <Animated.View style={[styles.winnerSection, podiumStyle]}>
          <Animated.View style={trophyStyle}>
            <Feather name="award" size={48} color={theme.gold} />
          </Animated.View>
          <ThemedText type="h4" style={[styles.winnerLabel, { color: theme.textSecondary }]}>
            Winner
          </ThemedText>
          <Avatar
            size={80}
            avatarIndex={winner.user.avatarIndex}
            imageUrl={winner.user.tiktokAvatarUrl}
          />
          <ThemedText type="h2" style={styles.winnerName}>
            {winner.user.displayName}
          </ThemedText>
          <ThemedText type="h3" style={{ color: theme.primary }}>
            {winner.score} points
          </ThemedText>
        </Animated.View>
      ) : null}

      {second || third ? (
        <Animated.View style={[styles.podiumRow, podiumStyle]}>
          {second ? (
            <View style={styles.podiumItem}>
              <View style={[styles.medal, { backgroundColor: theme.silver }]}>
                <ThemedText type="body" style={{ color: "#000000", fontWeight: "700" }}>
                  2
                </ThemedText>
              </View>
              <Avatar size={48} avatarIndex={second.user.avatarIndex} />
              <ThemedText type="small" numberOfLines={1} style={styles.podiumName}>
                {second.user.displayName}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {second.score}
              </ThemedText>
            </View>
          ) : null}
          {third ? (
            <View style={styles.podiumItem}>
              <View style={[styles.medal, { backgroundColor: theme.bronze }]}>
                <ThemedText type="body" style={{ color: "#000000", fontWeight: "700" }}>
                  3
                </ThemedText>
              </View>
              <Avatar size={48} avatarIndex={third.user.avatarIndex} />
              <ThemedText type="small" numberOfLines={1} style={styles.podiumName}>
                {third.user.displayName}
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {third.score}
              </ThemedText>
            </View>
          ) : null}
        </Animated.View>
      ) : null}

      {rest.length > 0 ? (
        <FlatList
          style={styles.restList}
          contentContainerStyle={{ paddingHorizontal: Spacing.lg }}
          data={rest}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <View style={[styles.restItem, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText type="body" style={{ color: theme.textSecondary, width: 30 }}>
                {index + 4}
              </ThemedText>
              <Avatar size={36} avatarIndex={item.user.avatarIndex} />
              <ThemedText type="body" style={{ flex: 1 }}>
                {item.user.displayName}
              </ThemedText>
              <ThemedText type="body" style={{ color: theme.textSecondary }}>
                {item.score}
              </ThemedText>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        />
      ) : null}

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Button onPress={handleShare} style={[styles.button, { backgroundColor: theme.backgroundDefault }]}>
          <View style={styles.buttonContent}>
            <Feather name="share" size={18} color={theme.text} />
            <ThemedText type="body" style={{ fontWeight: "600", marginLeft: Spacing.sm }}>
              Share Results
            </ThemedText>
          </View>
        </Button>
        <Button onPress={handlePlayAgain}>
          Play Again
        </Button>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  closeButton: {
    position: "absolute",
    right: Spacing.lg,
    top: 0,
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  winnerSection: {
    alignItems: "center",
    paddingVertical: Spacing.xl,
  },
  winnerLabel: {
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  winnerName: {
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  podiumRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing["2xl"],
    paddingVertical: Spacing.lg,
  },
  podiumItem: {
    alignItems: "center",
    gap: Spacing.xs,
  },
  medal: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  podiumName: {
    width: 80,
    textAlign: "center",
  },
  restList: {
    flex: 1,
    marginTop: Spacing.lg,
  },
  restItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    gap: Spacing.md,
  },
  button: {
    width: "100%",
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});
