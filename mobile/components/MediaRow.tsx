import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Colors } from "@/lib/theme";
import { fetchList, type MediaType } from "@/lib/tmdb";
import { PosterCard } from "./PosterCard";

interface MediaRowProps {
  title: string;
  mediaType: MediaType;
  path: string;
  genreId?: number;
}

export function MediaRow({ title, mediaType, path, genreId }: MediaRowProps) {
  const router = useRouter();
  const { data, isPending } = useQuery({
    queryKey: ["tmdb-row", mediaType, path, genreId],
    queryFn: () => fetchList({ mediaType, path, genreId, page: 1 }),
    staleTime: 1000 * 60 * 10,
  });

  const items = data?.items ?? [];

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      {isPending ? (
        <View style={styles.skeletonRow}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.skeletonCard} />
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          data={items}
          keyExtractor={(item) => `${item.mediaType}-${item.id}`}
          renderItem={({ item }) => (
            <PosterCard
              title={item.title}
              poster={item.poster}
              rating={item.rating}
              year={item.year}
              onPress={() =>
                router.push({
                  pathname: "/title/[mediaType]/[id]",
                  params: { mediaType: item.mediaType, id: String(item.id) },
                })
              }
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 22,
  },
  heading: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    paddingHorizontal: 16,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  skeletonRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
  },
  skeletonCard: {
    width: 132,
    height: 198,
    borderRadius: 12,
    backgroundColor: Colors.card,
  },
});
