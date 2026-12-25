import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/lib/theme";
import { fetchGenres, fetchList, type MediaType } from "@/lib/tmdb";
import { PosterCard } from "./PosterCard";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = Math.floor((SCREEN_WIDTH - 16 * 2 - 12 * 2) / 3);

interface CatalogBrowseScreenProps {
  title: string;
  mediaType: MediaType;
}

export function CatalogBrowseScreen({ title, mediaType }: CatalogBrowseScreenProps) {
  const router = useRouter();
  const [selectedGenre, setSelectedGenre] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data: genres = [] } = useQuery({
    queryKey: ["tmdb-genres", mediaType],
    queryFn: () => fetchGenres(mediaType),
    staleTime: 1000 * 60 * 60,
  });

  const path = selectedGenre ? `/discover/${mediaType}` : `/${mediaType}/popular`;

  const { data, isPending } = useQuery({
    queryKey: ["tmdb-catalog", mediaType, selectedGenre, page],
    queryFn: () => fetchList({ mediaType, path, genreId: selectedGenre, page }),
    staleTime: 1000 * 60 * 5,
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.genreScroll}
        contentContainerStyle={styles.genreRow}
      >
        <Pressable
          onPress={() => {
            setSelectedGenre(undefined);
            setPage(1);
          }}
          style={[styles.chip, !selectedGenre && styles.chipActive]}
        >
          <Text style={[styles.chipText, !selectedGenre && styles.chipTextActive]}>All</Text>
        </Pressable>
        {genres.map((g) => {
          const active = selectedGenre === g.id;
          return (
            <Pressable
              key={g.id}
              onPress={() => {
                setSelectedGenre(g.id);
                setPage(1);
              }}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{g.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isPending ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          numColumns={3}
          keyExtractor={(item) => `${item.mediaType}-${item.id}`}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => (
            <View style={{ marginBottom: 16 }}>
              <PosterCard
                title={item.title}
                poster={item.poster}
                rating={item.rating}
                year={item.year}
                width={CARD_WIDTH}
                onPress={() =>
                  router.push({
                    pathname: "/title/[mediaType]/[id]",
                    params: { mediaType: item.mediaType, id: String(item.id) },
                  })
                }
              />
            </View>
          )}
          ListFooterComponent={
            <View style={styles.pagination}>
              <Pressable
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
              >
                <Text style={styles.pageBtnText}>Prev</Text>
              </Pressable>
              <Text style={styles.pageLabel}>
                Page {page} / {totalPages}
              </Text>
              <Pressable
                disabled={page >= totalPages}
                onPress={() => setPage((p) => p + 1)}
                style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
              >
                <Text style={styles.pageBtnText}>Next</Text>
              </Pressable>
            </View>
          }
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
    paddingBottom: 10,
  },
  title: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  genreScroll: {
    flexGrow: 0,
    flexShrink: 0,
    marginBottom: 12,
  },
  genreRow: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
    alignItems: "center",
  },
  chip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    justifyContent: "center",
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 16,
    includeFontPadding: false,
    fontWeight: "600",
  },
  chipTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  row: {
    justifyContent: "flex-start",
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 14,
  },
  pageBtn: {
    backgroundColor: Colors.elevated,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageBtnText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  pageLabel: {
    color: Colors.muted,
    fontSize: 13,
  },
});
