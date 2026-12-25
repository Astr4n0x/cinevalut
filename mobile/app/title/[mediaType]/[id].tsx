import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "@/lib/auth";
import { buildDownloadUrl } from "@/lib/servers";
import { Colors } from "@/lib/theme";
import { fetchDetail, type MediaType } from "@/lib/tmdb";
import { useWatchlist } from "@/lib/watchlist";

export default function TitleDetailScreen() {
  const { mediaType, id } = useLocalSearchParams<{ mediaType: string; id: string }>();
  const router = useRouter();
  const normalizedType: MediaType = mediaType === "tv" ? "tv" : "movie";
  const numericId = Number(id);

  const { user } = useAuth();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const saved = isInWatchlist(normalizedType, numericId);

  const { data: detail, isPending, error } = useQuery({
    queryKey: ["tmdb-detail", normalizedType, numericId],
    queryFn: () => fetchDetail(normalizedType, numericId),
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
        <Text style={styles.errorText}>Could not load title details.</Text>
      </View>
    );
  }

  const handleWatchlist = async () => {
    if (!user) {
      Alert.alert("Sign in required", "Sign in on the Account tab to save titles to your watchlist.", [
        { text: "Cancel", style: "cancel" },
        { text: "Go to Account", onPress: () => router.push("/(tabs)/account") },
      ]);
      return;
    }
    await toggleWatchlist({
      media_id: detail.id,
      media_type: normalizedType,
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.backdrop,
      rating: detail.rating,
      year: detail.year,
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        {detail.backdrop || detail.poster ? (
          <Image
            source={{ uri: detail.backdrop ?? detail.poster ?? "" }}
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
        {detail.tagline ? <Text style={styles.tagline}>{detail.tagline}</Text> : null}

        <View style={styles.metaRow}>
          {detail.rating > 0 && (
            <View style={styles.metaChip}>
              <Ionicons name="star" size={13} color={Colors.primary} />
              <Text style={styles.metaText}>{detail.rating.toFixed(1)}</Text>
            </View>
          )}
          {detail.year ? <Text style={styles.metaText}>{detail.year}</Text> : null}
          {detail.runtime ? <Text style={styles.metaText}>{detail.runtime} min</Text> : null}
          {detail.seasons ? <Text style={styles.metaText}>{detail.seasons} Seasons</Text> : null}
        </View>

        {detail.genres.length > 0 && (
          <View style={styles.genres}>
            {detail.genres.map((g) => (
              <View key={g} style={styles.genrePill}>
                <Text style={styles.genreText}>{g}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.actions}>
          <Pressable
            style={styles.playBtn}
            onPress={() =>
              router.push({
                pathname: "/watch/[mediaType]/[id]",
                params: { mediaType: normalizedType, id: String(detail.id) },
              })
            }
          >
            <Ionicons name="play" size={16} color={Colors.primaryForeground} />
            <Text numberOfLines={1} style={styles.playBtnText}>
              Watch Now
            </Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryBtn, saved && styles.savedBtn]}
            onPress={() => void handleWatchlist()}
          >
            <Ionicons
              name={saved ? "bookmark" : "bookmark-outline"}
              size={17}
              color={saved ? Colors.primary : Colors.text}
            />
            <Text
              numberOfLines={1}
              style={[styles.secondaryBtnText, saved && { color: Colors.primary }]}
            >
              {saved ? "Saved" : "Watchlist"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.iconBtn}
            onPress={() =>
              void WebBrowser.openBrowserAsync(
                buildDownloadUrl({ mediaType: normalizedType, id: String(detail.id) }),
              )
            }
          >
            <Ionicons name="download-outline" size={18} color={Colors.text} />
          </Pressable>

          {detail.trailerUrl && (
            <Pressable
              style={styles.iconBtn}
              onPress={() => void Linking.openURL(detail.trailerUrl!)}
            >
              <Ionicons name="logo-youtube" size={18} color={Colors.accent} />
            </Pressable>
          )}
        </View>

        {detail.overview ? <Text style={styles.overview}>{detail.overview}</Text> : null}

        {detail.cast.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cast</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={detail.cast}
              keyExtractor={(c) => String(c.id)}
              renderItem={({ item }) => (
                <View style={styles.castCard}>
                  {item.photo ? (
                    <Image source={{ uri: item.photo }} style={styles.castPhoto} />
                  ) : (
                    <View style={[styles.castPhoto, styles.castPlaceholder]}>
                      <Ionicons name="person" size={24} color={Colors.muted} />
                    </View>
                  )}
                  <Text numberOfLines={1} style={styles.castName}>
                    {item.name}
                  </Text>
                  <Text numberOfLines={1} style={styles.castRole}>
                    {item.character}
                  </Text>
                </View>
              )}
            />
          </View>
        )}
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
    height: 290,
  },
  body: {
    paddingHorizontal: 16,
    marginTop: -24,
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  tagline: {
    color: Colors.muted,
    fontSize: 14,
    fontStyle: "italic",
    marginTop: 4,
  },
  metaRow: {
    flexDirection: "row",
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
  genres: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 12,
  },
  genrePill: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  genreText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
  },
  playBtn: {
    flex: 1,
    minWidth: 124,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 12,
  },
  playBtnText: {
    color: Colors.primaryForeground,
    fontSize: 14,
    fontWeight: "800",
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 11,
    height: 44,
    borderRadius: 12,
  },
  iconBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  savedBtn: {
    borderColor: "rgba(234, 179, 8, 0.45)",
  },
  secondaryBtnText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  overview: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 18,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  castCard: {
    width: 92,
    marginRight: 12,
  },
  castPhoto: {
    width: 92,
    height: 116,
    borderRadius: 10,
    backgroundColor: Colors.card,
  },
  castPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  castName: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 6,
  },
  castRole: {
    color: Colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
});
