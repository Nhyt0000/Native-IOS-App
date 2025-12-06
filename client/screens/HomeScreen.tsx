import React, { useState, useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Alert, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { RoomCard } from "@/components/RoomCard";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { useGame } from "@/contexts/GameContext";
import { Spacing, BorderRadius } from "@/constants/theme";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import type { Room } from "@shared/schema";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user } = useAuth();
  const { joinRoom } = useGame();

  const [roomCode, setRoomCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  const { data: rooms = [], refetch, isRefetching } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
    enabled: !!user,
  });

  const handleJoinRoom = useCallback(async () => {
    if (!roomCode.trim() || !user) return;

    setIsJoining(true);
    try {
      await joinRoom(roomCode.trim(), user.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.navigate("Lobby");
      setRoomCode("");
    } catch (error) {
      Alert.alert("Room Not Found", "Please check the room code and try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsJoining(false);
    }
  }, [roomCode, user, joinRoom, navigation]);

  const handleRoomPress = useCallback(async (room: Room) => {
    if (!user) return;
    
    setIsJoining(true);
    try {
      await joinRoom(room.code, user.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      navigation.navigate("Lobby");
    } catch (error) {
      Alert.alert("Could Not Join", "Unable to join this room. It may be full or no longer available.");
    } finally {
      setIsJoining(false);
    }
  }, [user, joinRoom, navigation]);

  const renderHeader = () => (
    <View style={styles.headerContent}>
      <Card elevation={1} style={styles.joinCard}>
        <ThemedText type="h3" style={styles.joinTitle}>
          Join a Room
        </ThemedText>
        <ThemedText type="small" style={[styles.joinSubtitle, { color: theme.textSecondary }]}>
          Enter the room code to join your friends
        </ThemedText>
        <View style={styles.joinInputRow}>
          <Input
            placeholder="Enter room code"
            value={roomCode}
            onChangeText={(text) => setRoomCode(text.toUpperCase())}
            autoCapitalize="characters"
            maxLength={6}
            containerStyle={styles.joinInput}
          />
          <Pressable
            onPress={handleJoinRoom}
            disabled={roomCode.length < 6 || isJoining}
            style={({ pressed }) => [
              styles.joinButton,
              { backgroundColor: theme.primary },
              pressed && { opacity: 0.8 },
              (roomCode.length < 6 || isJoining) && { opacity: 0.5 },
            ]}
          >
            <Feather name="arrow-right" size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </Card>

      {rooms.length > 0 ? (
        <ThemedText type="h4" style={styles.sectionTitle}>
          Open Rooms
        </ThemedText>
      ) : null}
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Feather name="users" size={64} color={theme.textTertiary} />
      <ThemedText type="h4" style={[styles.emptyTitle, { color: theme.textSecondary }]}>
        No open rooms
      </ThemedText>
      <ThemedText type="body" style={[styles.emptyText, { color: theme.textTertiary }]}>
        Create a room or join with a code to get started
      </ThemedText>
    </View>
  );

  return (
    <FlatList
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.fabSize + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
      data={rooms}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <RoomCard room={item} onPress={() => handleRoomPress(item)} />
      )}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContent: {
    marginBottom: Spacing.lg,
  },
  joinCard: {
    marginBottom: Spacing.xl,
  },
  joinTitle: {
    marginBottom: Spacing.xs,
  },
  joinSubtitle: {
    marginBottom: Spacing.lg,
  },
  joinInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  joinInput: {
    flex: 1,
  },
  joinButton: {
    width: Spacing.inputHeight,
    height: Spacing.inputHeight,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  emptyContainer: {
    alignItems: "center",
    paddingTop: Spacing["4xl"],
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    textAlign: "center",
  },
});
