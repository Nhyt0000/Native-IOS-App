import React, { useState } from "react";
import { View, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { ThemedText } from "@/components/ThemedText";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/contexts/AuthContext";
import { Spacing, BorderRadius } from "@/constants/theme";

const AVATAR_COLORS = [
  "#8B5CF6",
  "#3B82F6",
  "#EC4899",
  "#10B981",
  "#F59E0B",
  "#EF4444",
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { signUp } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const handleContinue = async () => {
    if (!displayName.trim()) {
      Alert.alert("Name Required", "Please enter a display name to continue.");
      return;
    }

    setIsLoading(true);
    try {
      const username = displayName.toLowerCase().replace(/\s+/g, "_") + "_" + Date.now();
      await signUp(username, displayName.trim(), selectedAvatar);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert("Error", "Failed to create profile. Please try again.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAwareScrollViewCompat
      style={[styles.container, { backgroundColor: theme.backgroundRoot }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + Spacing["4xl"],
          paddingBottom: insets.bottom + Spacing["2xl"],
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/icon.png")}
          style={styles.logo}
          contentFit="contain"
        />
        <ThemedText type="h1" style={styles.title}>
          Welcome to PartyGuess
        </ThemedText>
        <ThemedText type="body" style={[styles.subtitle, { color: theme.textSecondary }]}>
          The ultimate video guessing game for you and your friends
        </ThemedText>
      </View>

      <View style={styles.form}>
        <Input
          label="What should we call you?"
          placeholder="Enter your name"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={20}
        />

        <View style={styles.avatarSection}>
          <ThemedText type="small" style={styles.avatarLabel}>
            Choose your avatar color
          </ThemedText>
          <View style={styles.avatarGrid}>
            {AVATAR_COLORS.map((color, index) => (
              <View
                key={index}
                style={[
                  styles.avatarOption,
                  { backgroundColor: color },
                  selectedAvatar === index && styles.avatarSelected,
                  selectedAvatar === index && { borderColor: theme.text },
                ]}
                onTouchEnd={() => {
                  setSelectedAvatar(index);
                  Haptics.selectionAsync();
                }}
              >
                <Feather name="user" size={24} color="#FFFFFF" />
              </View>
            ))}
          </View>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          onPress={handleContinue}
          disabled={isLoading || !displayName.trim()}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            "Get Started"
          )}
        </Button>
        <ThemedText type="small" style={[styles.terms, { color: theme.textTertiary }]}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </ThemedText>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing["2xl"],
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: Spacing.xl,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  subtitle: {
    textAlign: "center",
  },
  form: {
    gap: Spacing["2xl"],
  },
  avatarSection: {
    gap: Spacing.md,
  },
  avatarLabel: {
    fontWeight: "500",
  },
  avatarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
    justifyContent: "center",
  },
  avatarOption: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "transparent",
  },
  avatarSelected: {
    borderWidth: 3,
  },
  footer: {
    gap: Spacing.lg,
  },
  terms: {
    textAlign: "center",
  },
});
