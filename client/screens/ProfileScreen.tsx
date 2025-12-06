import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Card } from "@/components/Card";
import { Avatar } from "@/components/Avatar";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { user } = useAuth();

  if (!user) return null;

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={{
        paddingTop: headerHeight + Spacing.xl,
        paddingBottom: tabBarHeight + Spacing.fabSize + Spacing["3xl"],
        paddingHorizontal: Spacing.lg,
      }}
      scrollIndicatorInsets={{ bottom: insets.bottom }}
    >
      <View style={styles.profileHeader}>
        <Avatar
          size={100}
          avatarIndex={user.avatarIndex}
          imageUrl={user.tiktokAvatarUrl}
        />
        <ThemedText type="h2" style={styles.displayName}>
          {user.displayName}
        </ThemedText>
        <ThemedText type="small" style={{ color: theme.textSecondary }}>
          @{user.username}
        </ThemedText>
      </View>

      <View style={styles.statsRow}>
        <Card elevation={1} style={styles.statCard}>
          <ThemedText type="h2" style={{ color: theme.primary }}>
            0
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Games Played
          </ThemedText>
        </Card>
        <Card elevation={1} style={styles.statCard}>
          <ThemedText type="h2" style={{ color: theme.success }}>
            0%
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Win Rate
          </ThemedText>
        </Card>
        <Card elevation={1} style={styles.statCard}>
          <ThemedText type="h2" style={{ color: theme.gold }}>
            0
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Total Points
          </ThemedText>
        </Card>
      </View>

      <Card elevation={1} style={styles.tiktokCard}>
        <View style={styles.tiktokHeader}>
          <View style={styles.tiktokInfo}>
            <View style={[styles.tiktokIcon, { backgroundColor: "#000000" }]}>
              <ThemedText type="body" style={{ color: "#FFFFFF", fontWeight: "700" }}>
                TT
              </ThemedText>
            </View>
            <View>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                TikTok
              </ThemedText>
              <ThemedText type="small" style={{ color: theme.textSecondary }}>
                {user.tiktokConnected ? "Connected" : "Not connected"}
              </ThemedText>
            </View>
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.connectButton,
              { backgroundColor: user.tiktokConnected ? theme.backgroundSecondary : theme.primary },
              pressed && { opacity: 0.8 },
            ]}
          >
            <ThemedText
              type="small"
              style={{ color: user.tiktokConnected ? theme.text : "#FFFFFF", fontWeight: "600" }}
            >
              {user.tiktokConnected ? "Manage" : "Connect"}
            </ThemedText>
          </Pressable>
        </View>
        {!user.tiktokConnected ? (
          <ThemedText type="small" style={[styles.tiktokDescription, { color: theme.textSecondary }]}>
            Connect your TikTok account to use your liked videos in the game
          </ThemedText>
        ) : null}
      </Card>

      <Card elevation={1} style={styles.uploadCard}>
        <Feather name="upload-cloud" size={32} color={theme.primary} />
        <View style={styles.uploadInfo}>
          <ThemedText type="body" style={{ fontWeight: "600" }}>
            Upload Videos
          </ThemedText>
          <ThemedText type="small" style={{ color: theme.textSecondary }}>
            Add your own videos to use in games
          </ThemedText>
        </View>
        <Feather name="chevron-right" size={20} color={theme.textTertiary} />
      </Card>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  profileHeader: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
  },
  displayName: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  tiktokCard: {
    marginBottom: Spacing.md,
  },
  tiktokHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tiktokInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  tiktokIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  connectButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  tiktokDescription: {
    marginTop: Spacing.md,
  },
  uploadCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  uploadInfo: {
    flex: 1,
  },
});
