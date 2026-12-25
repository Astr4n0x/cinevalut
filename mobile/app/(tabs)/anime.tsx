import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { PosterCard } from "@/components/PosterCard";
import { fetchAnimeHome, type AnimeItem } from "@/lib/anime";
import { Colors } from "@/lib/theme";

function AnimeRowSection({ title, items }: { title: string; items: AnimeItem[] }) {
  const router = useRouter();
  if (items.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{title}</Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rowContent}
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <PosterCard
            title={item.title}
            poster={item.poster}
            rating={item.rating}
            year={item.year}
            badge={item.episodes ? `${item.episodes} EP` : undefined}
            onPress={() =>
              router.push({
                pathname: "/anime/[id]",
                params: { id: String(item.id) },
              })
            }
          />
        )}
      />
    </View>
  );
}

export default function AnimeScreen() {
  const router = useRouter();
  const { data, isPending, error } = useQuery({
    queryKey: ["anime-home"],
    queryFn: fetchAnimeHome,
    staleTime: 1000 * 60 * 10,
  });

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Could not load anime catalog.</Text>
      </View>
    );
  }

  const hero = data.trending[0];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {hero && (
        <View style={styles.hero}>
          {hero.banner || hero.poster ? (
            <Image
              source={{ uri: hero.banner ?? hero.poster ?? "" }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : null}
          <LinearGradient
            colors={["rgba(12,13,20,0.25)", "rgba(12,13,20,0.65)", Colors.background]}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroContent}>
            <Text style={styles.heroTag}>TRENDING ANIME</Text>
            <Text numberOfLines={2} style={styles.heroTitle}>
              {hero.title}
            </Text>
            <Text numberOfLines={2} style={styles.heroOverview}>
              {hero.overview}
            </Text>
            <View style={styles.heroActions}>
              <Pressable
                style={styles.watchBtn}
                onPress={() =>
                  router.push({
                    pathname: "/anime/watch/[id]",
                    params: { id: String(hero.id), ep: "1", audio: "sub" },
                  })
                }
              >
                <Ionicons name="play" size={16} color={Colors.primaryForeground} />
                <Text style={styles.watchBtnText}>Watch EP 1</Text>
              </Pressable>
              <Pressable
                style={styles.infoBtn}
                onPress={() =>
                  router.push({
                    pathname: "/anime/[id]",
                    params: { id: String(hero.id) },
                  })
                }
              >
                <Text style={styles.infoBtnText}>Details</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      <AnimeRowSection title="Trending Now" items={data.trending} />
      <AnimeRowSection title="Currently Airing" items={data.airing} />
      <AnimeRowSection title="Most Popular" items={data.popular} />
      <AnimeRowSection title="Top Rated" items={data.topRated} />
      <AnimeRowSection title="Anime Movies" items={data.movies} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: 32,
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
    height: 360,
    justifyContent: "flex-end",
  },
  heroContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  heroTag: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  heroTitle: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: "800",
  },
  heroOverview: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  heroActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  watchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  watchBtnText: {
    color: Colors.primaryForeground,
    fontSize: 14,
    fontWeight: "800",
  },
  infoBtn: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  infoBtnText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  section: {
    marginTop: 22,
  },
  heading: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: "700",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  rowContent: {
    paddingHorizontal: 16,
  },
});
