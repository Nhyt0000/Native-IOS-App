import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator, Alert, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useGame } from "@/contexts/GameContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const GAME_MODES = [
  { id: "user_videos", name: "User Videos", icon: "upload" as const, description: "Use videos uploaded by players" },
  { id: "public_videos", name: "Public Videos", icon: "globe" as const, description: "Use curated public videos" },
  { id: "tiktok_mode", name: "TikTok Mode", icon: "video" as const, description: "Use TikTok liked videos", requiresTikTok: true },
];

export default function CreateRoomScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();
  const { createRoom } = useGame();

  const [roomName, setRoomName] = useState("");
  const [gameMode, setGameMode] = useState("user_videos");
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [roundCount, setRoundCount] = useState(5);
  const [timeLimit, setTimeLimit] = useState(30);
  const [isPrivate, setIsPrivate] = useState(true);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!roomName.trim() || !user) return;

    setIsCreating(true);
    try {
      await createRoom(user.id, {
        name: roomName.trim(),
        gameMode,
        maxPlayers,
        roundCount,
        timeLimit,
        isPrivate,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.replace("Lobby");
    } catch (error) {
      Alert.alert("Error", "Failed to create room. Please try again.");
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: Spacing.xl,
        paddingBottom: insets.bottom + Spacing["2xl"],
        paddingHorizontal: Spacing.lg,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <Input
        label="Room Name"
        placeholder="Enter a fun name for your room"
        value={roomName}
        onChangeText={setRoomName}
        maxLength={30}
        containerStyle={styles.inputContainer}
      />

      <View style={styles.section}>
        <ThemedText type="small" style={styles.sectionLabel}>
          Game Mode
        </ThemedText>
        <View style={styles.gameModeGrid}>
          {GAME_MODES.map((mode) => {
            const isSelected = gameMode === mode.id;
            const isLocked = mode.requiresTikTok && !user?.tiktokConnected;

            return (
              <Pressable
                key={mode.id}
                onPress={() => {
                  if (!isLocked) {
                    setGameMode(mode.id);
                    Haptics.selectionAsync();
                  }
                }}
                style={({ pressed }) => [
                  styles.gameModeCard,
                  { backgroundColor: theme.backgroundDefault },
                  isSelected && { borderColor: theme.primary, borderWidth: 2 },
                  pressed && { opacity: 0.8 },
                  isLocked && { opacity: 0.5 },
                ]}
              >
                <View style={[styles.gameModeIcon, { backgroundColor: isSelected ? theme.primary : theme.backgroundSecondary }]}>
                  <Feather name={mode.icon} size={20} color={isSelected ? "#FFFFFF" : theme.text} />
                </View>
                <ThemedText type="small" style={{ fontWeight: "600", textAlign: "center" }}>
                  {mode.name}
                </ThemedText>
                {isLocked ? (
                  <Feather name="lock" size={14} color={theme.textTertiary} style={styles.lockIcon} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={styles.sectionLabel}>
          Max Players: {maxPlayers}
        </ThemedText>
        <View style={styles.sliderRow}>
          {[4, 6, 8, 10].map((num) => (
            <Pressable
              key={num}
              onPress={() => {
                setMaxPlayers(num);
                Haptics.selectionAsync();
              }}
              style={[
                styles.sliderOption,
                { backgroundColor: maxPlayers === num ? theme.primary : theme.backgroundDefault },
              ]}
            >
              <ThemedText
                type="body"
                style={{ color: maxPlayers === num ? "#FFFFFF" : theme.text, fontWeight: "600" }}
              >
                {num}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={styles.sectionLabel}>
          Rounds: {roundCount}
        </ThemedText>
        <View style={styles.sliderRow}>
          {[3, 5, 7, 10].map((num) => (
            <Pressable
              key={num}
              onPress={() => {
                setRoundCount(num);
                Haptics.selectionAsync();
              }}
              style={[
                styles.sliderOption,
                { backgroundColor: roundCount === num ? theme.primary : theme.backgroundDefault },
              ]}
            >
              <ThemedText
                type="body"
                style={{ color: roundCount === num ? "#FFFFFF" : theme.text, fontWeight: "600" }}
              >
                {num}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="small" style={styles.sectionLabel}>
          Time per Round: {timeLimit}s
        </ThemedText>
        <View style={styles.sliderRow}>
          {[15, 30, 45, 60].map((num) => (
            <Pressable
              key={num}
              onPress={() => {
                setTimeLimit(num);
                Haptics.selectionAsync();
              }}
              style={[
                styles.sliderOption,
                { backgroundColor: timeLimit === num ? theme.primary : theme.backgroundDefault },
              ]}
            >
              <ThemedText
                type="body"
                style={{ color: timeLimit === num ? "#FFFFFF" : theme.text, fontWeight: "600" }}
              >
                {num}s
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <Card elevation={1} style={styles.privacyCard}>
        <View style={styles.privacyInfo}>
          <Feather name={isPrivate ? "lock" : "globe"} size={20} color={theme.text} />
          <View style={{ flex: 1 }}>
            <ThemedText type="body" style={{ fontWeight: "600" }}>
              {isPrivate ? "Private Room" : "Public Room"}
            </ThemedText>
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {isPrivate ? "Only players with the code can join" : "Anyone can find and join this room"}
            </ThemedText>
          </View>
          <Pressable
            onPress={() => {
              setIsPrivate(!isPrivate);
              Haptics.selectionAsync();
            }}
            style={[
              styles.toggle,
              { backgroundColor: isPrivate ? theme.primary : theme.backgroundSecondary },
            ]}
          >
            <View
              style={[
                styles.toggleKnob,
                { transform: [{ translateX: isPrivate ? 20 : 0 }] },
              ]}
            />
          </Pressable>
        </View>
      </Card>

      <Button
        onPress={handleCreate}
        disabled={isCreating || !roomName.trim()}
        style={styles.createButton}
      >
        {isCreating ? <ActivityIndicator color="#FFFFFF" /> : "Create Room"}
      </Button>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionLabel: {
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  gameModeGrid: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  gameModeCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    gap: Spacing.sm,
    borderWidth: 2,
    borderColor: "transparent",
  },
  gameModeIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  lockIcon: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
  },
  sliderRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  sliderOption: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
  },
  privacyCard: {
    marginBottom: Spacing.xl,
  },
  privacyInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  toggle: {
    width: 48,
    height: 28,
    borderRadius: BorderRadius.full,
    padding: 4,
  },
  toggleKnob: {
    width: 20,
    height: 20,
    borderRadius: BorderRadius.full,
    backgroundColor: "#FFFFFF",
  },
  createButton: {
    marginTop: Spacing.md,
  },
});
