import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PosterCard } from "@/components/PosterCard";
import { fetchAnimeBrowse } from "@/lib/anime";
import { Colors } from "@/lib/theme";
import { fetchList } from "@/lib/tmdb";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = Math.floor((SCREEN_WIDTH - 16 * 2 - 12 * 2) / 3);

type SearchMode = "all" | "movie" | "tv" | "anime";

export default function SearchScreen() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<SearchMode>("all");

  const { data: tmdbData, isFetching: tmdbLoading } = useQuery({
    queryKey: ["search-tmdb", query, mode],
    enabled: query.length > 0 && mode !== "anime",
    queryFn: () =>
      fetchList({
        mediaType: mode === "tv" ? "tv" : "movie",
        path:
          mode === "all"
            ? "/search/multi"
            : mode === "tv"
              ? "/search/tv"
              : "/search/movie",
        query,
        page: 1,
      }),
  });

  const { data: animeData, isFetching: animeLoading } = useQuery({
    queryKey: ["search-anime", query],
    enabled: query.length > 0 && (mode === "all" || mode === "anime"),
    queryFn: () => fetchAnimeBrowse({ query, page: 1 }),
  });

  const tmdbItems = (tmdbData?.items ?? []).map((item) => ({
    key: `${item.mediaType}-${item.id}`,
    id: item.id,
    kind: item.mediaType as "movie" | "tv" | "anime",
    title: item.title,
    poster: item.poster,
    rating: item.rating,
    year: item.year,
  }));

  const animeItems = (animeData?.items ?? []).map((item) => ({
    key: `anime-${item.id}`,
    id: item.id,
    kind: "anime" as const,
    title: item.title,
    poster: item.poster,
    rating: item.rating,
    year: item.year,
  }));

  const combined =
    mode === "anime"
      ? animeItems
      : mode === "movie" || mode === "tv"
        ? tmdbItems
        : [...tmdbItems, ...animeItems];

  const isLoading = tmdbLoading || animeLoading;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Search</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.muted} />
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => setQuery(input.trim())}
            placeholder="Search movies, series, anime..."
            placeholderTextColor={Colors.muted}
            returnKeyType="search"
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {input.length > 0 && (
            <Pressable
              onPress={() => {
                setInput("");
                setQuery("");
              }}
            >
              <Ionicons name="close-circle" size={18} color={Colors.muted} />
            </Pressable>
          )}
        </View>

        <View style={styles.tabs}>
          {(["all", "movie", "tv", "anime"] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[styles.tab, mode === m && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                {m === "all" ? "All" : m === "movie" ? "Movies" : m === "tv" ? "Series" : "Anime"}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {!query ? (
        <View style={styles.center}>
          <Ionicons name="film-outline" size={44} color={Colors.muted} />
          <Text style={styles.emptyText}>Type a title and press Search</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : combined.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No results found for "{query}"</Text>
        </View>
      ) : (
        <FlatList
          data={combined}
          numColumns={3}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <View style={{ marginBottom: 16 }}>
              <PosterCard
                title={item.title}
                poster={item.poster}
                rating={item.rating}
                year={item.year}
                width={CARD_WIDTH}
                onPress={() => {
                  if (item.kind === "anime") {
                    router.push({ pathname: "/anime/[id]", params: { id: String(item.id) } });
                  } else {
                    router.push({
                      pathname: "/title/[mediaType]/[id]",
                      params: { mediaType: item.kind, id: String(item.id) },
                    });
                  }
                }}
              />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "800",
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  input: {
    flex: 1,
    color: Colors.text,
    fontSize: 15,
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  tab: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  tabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  tabTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    color: Colors.muted,
    fontSize: 14,
  },
  grid: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
});
