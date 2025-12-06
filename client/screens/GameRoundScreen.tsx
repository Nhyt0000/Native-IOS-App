import React, { useState, useEffect, useCallback } from "react";
import { View, StyleSheet, Pressable, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useGame } from "@/contexts/GameContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const QUESTIONS = [
  "Who liked this video?",
  "Who shared this video?",
  "Who commented on this video?",
  "Who saved this video?",
];

export default function GameRoundScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();
  const { room, players, currentPlayer, submitVote, nextRound } = useGame();

  const [timeLeft, setTimeLeft] = useState(room?.timeLimit || 30);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [showReveal, setShowReveal] = useState(false);
  const [correctPlayerId] = useState(() => {
    const otherPlayers = players.filter(p => p.userId !== user?.id);
    return otherPlayers.length > 0 
      ? otherPlayers[Math.floor(Math.random() * otherPlayers.length)].id 
      : null;
  });

  const progressWidth = useSharedValue(100);
  const revealScale = useSharedValue(0);

  useEffect(() => {
    if (room?.status === "finished") {
      navigation.replace("Scoreboard");
    }
  }, [room?.status, navigation]);

  useEffect(() => {
    progressWidth.value = withTiming(0, { duration: (room?.timeLimit || 30) * 1000 });

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!hasVoted) {
            handleAutoVote();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [room?.timeLimit]);

  const handleAutoVote = () => {
    if (players.length > 0 && !hasVoted) {
      const randomPlayer = players[Math.floor(Math.random() * players.length)];
      handleConfirmVote(randomPlayer.id);
    }
  };

  const handleSelectPlayer = (playerId: string) => {
    if (hasVoted) return;
    setSelectedPlayer(playerId);
    Haptics.selectionAsync();
  };

  const handleConfirmVote = useCallback((playerId?: string) => {
    const voteFor = playerId || selectedPlayer;
    if (!voteFor || hasVoted) return;

    setHasVoted(true);
    submitVote(voteFor);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    setTimeout(() => {
      setShowReveal(true);
      revealScale.value = withSpring(1);
      
      if (voteFor === correctPlayerId) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }

      setTimeout(() => {
        if (room && room.currentRound < room.roundCount) {
          nextRound();
          setTimeLeft(room.timeLimit);
          setSelectedPlayer(null);
          setHasVoted(false);
          setShowReveal(false);
          revealScale.value = 0;
          progressWidth.value = 100;
          progressWidth.value = withTiming(0, { duration: room.timeLimit * 1000 });
        } else {
          navigation.replace("Scoreboard");
        }
      }, 3000);
    }, 1000);
  }, [selectedPlayer, hasVoted, submitVote, correctPlayerId, revealScale, room, nextRound, progressWidth, navigation]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  const revealStyle = useAnimatedStyle(() => ({
    transform: [{ scale: revealScale.value }],
    opacity: revealScale.value,
  }));

  const question = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
  const correctPlayer = players.find(p => p.id === correctPlayerId);
  const isCorrect = selectedPlayer === correctPlayerId;

  if (!room) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <Animated.View style={[styles.progressBar, { backgroundColor: theme.primary }, progressStyle]} />

      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <View style={styles.roundBadge}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Round {room.currentRound} of {room.roundCount}
          </ThemedText>
        </View>
        <View style={[styles.timerBadge, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="clock" size={16} color={timeLeft <= 10 ? theme.error : theme.text} />
          <ThemedText
            type="body"
            style={{ fontWeight: "700", color: timeLeft <= 10 ? theme.error : theme.text }}
          >
            {timeLeft}s
          </ThemedText>
        </View>
      </View>

      <View style={styles.videoContainer}>
        <View style={[styles.videoPlaceholder, { backgroundColor: theme.backgroundDefault }]}>
          <Feather name="play-circle" size={64} color={theme.textTertiary} />
          <ThemedText type="small" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
            Video would play here
          </ThemedText>
        </View>
      </View>

      <View style={styles.questionContainer}>
        <ThemedText type="h3" style={styles.question}>
          {question}
        </ThemedText>
      </View>

      <FlatList
        style={styles.playerGrid}
        contentContainerStyle={styles.playerGridContent}
        data={players}
        numColumns={3}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const isSelected = selectedPlayer === item.id;
          return (
            <Pressable
              onPress={() => handleSelectPlayer(item.id)}
              disabled={hasVoted}
              style={({ pressed }) => [
                styles.playerOption,
                { backgroundColor: theme.backgroundDefault },
                isSelected && { borderColor: theme.primary, borderWidth: 2 },
                pressed && { opacity: 0.8 },
              ]}
            >
              <Avatar
                size={48}
                avatarIndex={item.user.avatarIndex}
                imageUrl={item.user.tiktokAvatarUrl}
              />
              <ThemedText type="small" numberOfLines={1} style={styles.playerName}>
                {item.user.displayName}
              </ThemedText>
              {isSelected ? (
                <View style={[styles.checkBadge, { backgroundColor: theme.primary }]}>
                  <Feather name="check" size={12} color="#FFFFFF" />
                </View>
              ) : null}
            </Pressable>
          );
        }}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Button
          onPress={() => handleConfirmVote()}
          disabled={!selectedPlayer || hasVoted}
        >
          {hasVoted ? "Waiting for results..." : "Confirm Vote"}
        </Button>
      </View>

      {showReveal ? (
        <Animated.View style={[styles.revealOverlay, revealStyle]}>
          <View style={[styles.revealCard, { backgroundColor: theme.backgroundDefault }]}>
            <View style={[styles.revealIcon, { backgroundColor: isCorrect ? theme.success : theme.error }]}>
              <Feather name={isCorrect ? "check" : "x"} size={32} color="#FFFFFF" />
            </View>
            <ThemedText type="h2" style={styles.revealTitle}>
              {isCorrect ? "Correct!" : "Wrong!"}
            </ThemedText>
            {correctPlayer ? (
              <>
                <ThemedText type="body" style={{ color: theme.textSecondary, marginBottom: Spacing.md }}>
                  The answer was
                </ThemedText>
                <Avatar
                  size={64}
                  avatarIndex={correctPlayer.user.avatarIndex}
                  imageUrl={correctPlayer.user.tiktokAvatarUrl}
                />
                <ThemedText type="h4" style={{ marginTop: Spacing.md }}>
                  {correctPlayer.user.displayName}
                </ThemedText>
              </>
            ) : null}
            {isCorrect ? (
              <View style={[styles.pointsBadge, { backgroundColor: theme.primary }]}>
                <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "700" }}>
                  +100 points
                </ThemedText>
              </View>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressBar: {
    position: "absolute",
    top: 0,
    left: 0,
    height: 4,
    zIndex: 100,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  roundBadge: {},
  timerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  videoContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  videoPlaceholder: {
    aspectRatio: 16 / 9,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  questionContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  question: {
    textAlign: "center",
  },
  playerGrid: {
    flex: 1,
  },
  playerGridContent: {
    paddingHorizontal: Spacing.lg,
  },
  playerOption: {
    flex: 1,
    margin: Spacing.xs,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
    position: "relative",
  },
  playerName: {
    marginTop: Spacing.sm,
    textAlign: "center",
  },
  checkBadge: {
    position: "absolute",
    top: Spacing.xs,
    right: Spacing.xs,
    width: 20,
    height: 20,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  revealOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.8)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 200,
  },
  revealCard: {
    width: "80%",
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    alignItems: "center",
  },
  revealIcon: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  revealTitle: {
    marginBottom: Spacing.md,
  },
  pointsBadge: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
});
