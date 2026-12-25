import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { fetchAnimeDetail } from "@/lib/anime";
import { useAuth } from "@/lib/auth";
import { Colors } from "@/lib/theme";
import { useWatchlist } from "@/lib/watchlist";

export default function AnimeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const numericId = Number(id);

  const { user } = useAuth();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const saved = isInWatchlist("anime", numericId);

  const { data: detail, isPending, error } = useQuery({
    queryKey: ["anime-detail", numericId],
    queryFn: () => fetchAnimeDetail(numericId),
    enabled: Number.isFinite(numericId),
  });

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error || !detail) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Could not load anime details.</Text>
      </View>
    );
  }

  const totalEp = detail.episodes ?? Math.max(detail.episodeTitles.length, 1);

  const handleWatchlist = async () => {
    if (!user) {
      Alert.alert("Sign in required", "Sign in on the Account tab to save anime to your watchlist.", [
        { text: "Cancel", style: "cancel" },
        { text: "Go to Account", onPress: () => router.push("/(tabs)/account") },
      ]);
      return;
    }
    await toggleWatchlist({
      media_id: detail.id,
      media_type: "anime",
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.banner,
      rating: detail.rating ?? 0,
      year: detail.year,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        {detail.banner || detail.poster ? (
          <Image
            source={{ uri: detail.banner ?? detail.poster ?? "" }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : null}
        <LinearGradient
          colors={["transparent", "rgba(12,13,20,0.55)", Colors.background]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <View style={styles.body}>
        <Text style={styles.title}>{detail.title}</Text>
        <View style={styles.metaRow}>
          {detail.rating != null && (
            <View style={styles.metaChip}>
              <Ionicons name="star" size={13} color={Colors.primary} />
              <Text style={styles.metaText}>{detail.rating.toFixed(1)}</Text>
            </View>
          )}
          {detail.year ? <Text style={styles.metaText}>{detail.year}</Text> : null}
          {detail.status ? <Text style={styles.metaText}>{detail.status}</Text> : null}
          {detail.episodes ? <Text style={styles.metaText}>{detail.episodes} EP</Text> : null}
        </View>

        <View style={styles.actions}>
          <Pressable
            style={styles.playBtn}
            onPress={() =>
              router.push({
                pathname: "/anime/watch/[id]",
                params: { id: String(detail.id), ep: "1", audio: "sub" },
              })
            }
          >
            <Ionicons name="play" size={18} color={Colors.primaryForeground} />
            <Text style={styles.playBtnText}>Watch EP 1</Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryBtn, saved && styles.savedBtn]}
            onPress={() => void handleWatchlist()}
          >
            <Ionicons
              name={saved ? "bookmark" : "bookmark-outline"}
              size={18}
              color={saved ? Colors.primary : Colors.text}
            />
            <Text style={[styles.secondaryBtnText, saved && { color: Colors.primary }]}>
              {saved ? "Saved" : "Watchlist"}
            </Text>
          </Pressable>
        </View>

        {detail.overview ? <Text style={styles.overview}>{detail.overview}</Text> : null}

        <Text style={styles.sectionTitle}>Episodes</Text>
        <View style={styles.epGrid}>
          {Array.from({ length: Math.min(totalEp, 60) }, (_, i) => i + 1).map((epNum) => (
            <Pressable
              key={epNum}
              style={styles.epBtn}
              onPress={() =>
                router.push({
                  pathname: "/anime/watch/[id]",
                  params: { id: String(detail.id), ep: String(epNum), audio: "sub" },
                })
              }
            >
              <Text style={styles.epText}>{epNum}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    color: Colors.muted,
    fontSize: 14,
  },
  hero: {
    height: 280,
  },
  body: {
    paddingHorizontal: 16,
    marginTop: -24,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
    marginTop: 10,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  playBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    height: 46,
    borderRadius: 12,
  },
  playBtnText: {
    color: Colors.primaryForeground,
    fontSize: 15,
    fontWeight: "800",
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 12,
  },
  savedBtn: {
    borderColor: "rgba(234, 179, 8, 0.45)",
  },
  secondaryBtnText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  overview: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 18,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginTop: 24,
    marginBottom: 12,
  },
  epGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  epBtn: {
    width: 48,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  epText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
});
