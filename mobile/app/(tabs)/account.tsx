import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PosterCard } from "@/components/PosterCard";
import { useAuth } from "@/lib/auth";
import { Colors } from "@/lib/theme";
import { formatSeriesEpisodeTag, useWatchHistory } from "@/lib/watch-history";
import { useWatchlist } from "@/lib/watchlist";

export default function AccountScreen() {
  const router = useRouter();
  const {
    user,
    loading,
    isConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
  } = useAuth();
  const { items: history, removeWatch } = useWatchHistory();
  const { items: watchlist, removeFromWatchlist } = useWatchlist();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "signin") {
        const res = await signInWithEmail(email.trim(), password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUpWithEmail(email.trim(), password, fullName.trim() || undefined);
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailVerification) {
          setNotice("Account created! Check your email to confirm your address before signing in.");
        } else {
          setNotice("Account created and signed in!");
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (res.error) setError(res.error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.center} edges={["top"]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.authCard}>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={28} color={Colors.primary} />
              </View>
              <Text style={styles.authTitle}>
                {mode === "signin" ? "Sign in to CineVault" : "Create CineVault Account"}
              </Text>
              <Text style={styles.authSubtitle}>
                Sync your Watchlist and Continue Watching across mobile, web, and TV.
              </Text>

              {!isConfigured && (
                <View style={styles.warnBox}>
                  <Text style={styles.warnText}>
                    Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and
                    EXPO_PUBLIC_SUPABASE_ANON_KEY to mobile/.env.
                  </Text>
                </View>
              )}

              <Pressable
                style={({ pressed }) => [styles.googleBtn, pressed && { opacity: 0.85 }]}
                onPress={() => void handleGoogle()}
                disabled={submitting}
              >
                <Ionicons name="logo-google" size={18} color={Colors.text} />
                <Text style={styles.googleBtnText}>Continue with Google</Text>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              {mode === "signup" && (
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Full Name (optional)"
                  placeholderTextColor={Colors.muted}
                  style={styles.input}
                />
              )}

              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Email address"
                placeholderTextColor={Colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.input}
              />

              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={Colors.muted}
                secureTextEntry
                style={styles.input}
              />

              {error && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {notice && (
                <View style={styles.noticeBox}>
                  <Text style={styles.noticeText}>{notice}</Text>
                </View>
              )}

              <Pressable
                style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.85 }]}
                onPress={() => void handleSubmit()}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color={Colors.primaryForeground} />
                ) : (
                  <Text style={styles.submitBtnText}>
                    {mode === "signin" ? "Sign In" : "Create Account"}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => {
                  setMode((m) => (m === "signin" ? "signup" : "signin"));
                  setError(null);
                  setNotice(null);
                }}
                style={styles.switchModeBtn}
              >
                <Text style={styles.switchModeText}>
                  {mode === "signin"
                    ? "Don't have an account? Sign Up"
                    : "Already have an account? Sign In"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  const displayName =
    (user.user_metadata?.["full_name"] as string | undefined) ||
    user.email?.split("@")[0] ||
    "CineVault Member";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.profileScroll}>
        <View style={styles.profileCard}>
          <View style={styles.profileLeft}>
            <View style={styles.avatarCircleSmall}>
              <Ionicons name="person" size={22} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={styles.profileName}>
                {displayName}
              </Text>
              <Text numberOfLines={1} style={styles.profileEmail}>
                {user.email}
              </Text>
            </View>
          </View>
          <Pressable style={styles.signOutBtn} onPress={() => void signOut()}>
            <Ionicons name="log-out-outline" size={18} color={Colors.text} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Watchlist ({watchlist.length})</Text>
          {watchlist.length === 0 ? (
            <Text style={styles.emptySection}>
              Your watchlist is empty. Tap + Watchlist on any title to save it here.
            </Text>
          ) : (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={watchlist}
              keyExtractor={(item) => item.media_key}
              renderItem={({ item }) => (
                <PosterCard
                  title={item.title}
                  poster={item.poster}
                  rating={item.rating}
                  year={item.year}
                  onRemove={() => void removeFromWatchlist(item.media_key)}
                  onPress={() => {
                    if (item.media_type === "anime") {
                      router.push({ pathname: "/anime/[id]", params: { id: String(item.media_id) } });
                    } else {
                      router.push({
                        pathname: "/title/[mediaType]/[id]",
                        params: { mediaType: item.media_type, id: String(item.media_id) },
                      });
                    }
                  }}
                />
              )}
            />
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Watch History ({history.length})</Text>
          {history.length === 0 ? (
            <Text style={styles.emptySection}>
              Titles you watch will appear here so you can resume anytime.
            </Text>
          ) : (
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={history}
              keyExtractor={(item) => item.media_key}
              renderItem={({ item }) => (
                <PosterCard
                  title={item.title}
                  poster={item.poster}
                  rating={item.rating}
                  year={item.year}
                  badge={formatSeriesEpisodeTag(item)}
                  onRemove={() => void removeWatch(item.media_key)}
                  onPress={() => {
                    if (item.media_type === "anime") {
                      router.push({
                        pathname: "/anime/watch/[id]",
                        params: {
                          id: String(item.media_id),
                          ep: String(item.episode ?? 1),
                          audio: item.audio ?? "sub",
                        },
                      });
                    } else {
                      router.push({
                        pathname: "/watch/[mediaType]/[id]",
                        params: {
                          mediaType: item.media_type,
                          id: String(item.media_id),
                          season: item.media_type === "tv" ? String(item.season ?? 1) : undefined,
                          episode: item.media_type === "tv" ? String(item.episode ?? 1) : undefined,
                        },
                      });
                    }
                  }}
                />
              )}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  authScroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
  },
  authCard: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(234, 179, 8, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  authTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  authSubtitle: {
    color: Colors.muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 19,
  },
  warnBox: {
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  warnText: {
    color: "#fde68a",
    fontSize: 12,
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    height: 48,
  },
  googleBtnText: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    color: Colors.muted,
    fontSize: 11,
    fontWeight: "700",
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    color: Colors.text,
    fontSize: 15,
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.14)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 13,
  },
  noticeBox: {
    backgroundColor: "rgba(34, 197, 94, 0.14)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: {
    color: "#86efac",
    fontSize: 13,
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitBtnText: {
    color: Colors.primaryForeground,
    fontSize: 15,
    fontWeight: "800",
  },
  switchModeBtn: {
    marginTop: 16,
    alignItems: "center",
  },
  switchModeText: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  profileScroll: {
    padding: 16,
    paddingBottom: 36,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  profileLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircleSmall: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(234, 179, 8, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  profileEmail: {
    color: Colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  signOutText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  section: {
    marginTop: 26,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  emptySection: {
    color: Colors.muted,
    fontSize: 13,
    lineHeight: 19,
  },
});
