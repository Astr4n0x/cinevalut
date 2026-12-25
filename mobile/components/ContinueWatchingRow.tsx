import { useRouter } from "expo-router";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { Colors } from "@/lib/theme";
import { formatSeriesEpisodeTag, useWatchHistory } from "@/lib/watch-history";
import { PosterCard } from "./PosterCard";

export function ContinueWatchingRow() {
  const { user } = useAuth();
  const { items, removeWatch } = useWatchHistory();
  const router = useRouter();

  if (!user || items.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Continue Watching</Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        data={items}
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
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 18,
  },
  heading: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  listContent: {
    paddingHorizontal: 16,
  },
});
