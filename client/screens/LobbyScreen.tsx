import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, FlatList, Alert, Share, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { PlayerCard } from "@/components/PlayerCard";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useGame } from "@/contexts/GameContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function LobbyScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();
  const { room, players, currentPlayer, leaveRoom, setReady, startGame } = useGame();

  const [isReady, setIsReadyState] = useState(false);

  useEffect(() => {
    if (room?.status === "playing") {
      navigation.replace("GameRound");
    }
  }, [room?.status, navigation]);

  const isHost = room?.hostId === user?.id;
  const allReady = players.length >= 2 && players.every(p => p.isReady || p.userId === user?.id);
  const canStart = isHost && allReady && players.length >= 2;

  const handleToggleReady = useCallback(() => {
    const newReady = !isReady;
    setIsReadyState(newReady);
    setReady(newReady);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [isReady, setReady]);

  const handleStartGame = useCallback(() => {
    startGame();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [startGame]);

  const handleLeave = useCallback(() => {
    Alert.alert(
      "Leave Room",
      "Are you sure you want to leave this room?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Leave",
          style: "destructive",
          onPress: async () => {
            await leaveRoom();
            navigation.goBack();
          },
        },
      ]
    );
  }, [leaveRoom, navigation]);

  const handleShare = useCallback(async () => {
    if (!room) return;
    try {
      await Share.share({
        message: `Join my PartyGuess room! Code: ${room.code}`,
      });
    } catch (error) {
      console.error(error);
    }
  }, [room]);

  if (!room) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
        <Pressable
          onPress={handleLeave}
          style={({ pressed }) => [
            styles.headerButton,
            { backgroundColor: theme.backgroundDefault },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Feather name="x" size={20} color={theme.text} />
        </Pressable>

        <View style={styles.codeContainer}>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Room Code
          </ThemedText>
          <ThemedText type="h2" style={styles.code}>
            {room.code}
          </ThemedText>
        </View>

        <Pressable
          onPress={handleShare}
          style={({ pressed }) => [
            styles.headerButton,
            { backgroundColor: theme.primary },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Feather name="share" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      <View style={styles.roomInfo}>
        <ThemedText type="h3">{room.name}</ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          {room.roundCount} rounds - {room.timeLimit}s per round
        </ThemedText>
      </View>

      <View style={styles.playersHeader}>
        <ThemedText type="h4">Players ({players.length}/{room.maxPlayers})</ThemedText>
      </View>

      <FlatList
        style={styles.playersList}
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingBottom: Spacing["2xl"],
        }}
        data={players}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PlayerCard
            player={item}
            isHost={item.userId === room.hostId}
            isCurrentUser={item.userId === user?.id}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListEmptyComponent={() => (
          <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
            Waiting for players to join...
          </ThemedText>
        )}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        {isHost ? (
          <Button onPress={handleStartGame} disabled={!canStart}>
            {canStart ? "Start Game" : players.length < 2 ? "Need 2+ Players" : "Waiting for Ready"}
          </Button>
        ) : (
          <Button
            onPress={handleToggleReady}
            style={isReady ? { backgroundColor: theme.success } : undefined}
          >
            {isReady ? "Ready!" : "Ready Up"}
          </Button>
        )}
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
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  codeContainer: {
    alignItems: "center",
  },
  code: {
    letterSpacing: 4,
    fontWeight: "700",
  },
  roomInfo: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  playersHeader: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  playersList: {
    flex: 1,
  },
  emptyText: {
    textAlign: "center",
    paddingTop: Spacing.xl,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
});
