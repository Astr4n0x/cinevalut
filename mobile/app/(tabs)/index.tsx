import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ContinueWatchingRow } from "@/components/ContinueWatchingRow";
import { HeroCarousel } from "@/components/HeroCarousel";
import { MediaRow } from "@/components/MediaRow";
import { Colors } from "@/lib/theme";

export default function HomeScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.brandOverlay} pointerEvents="none">
        <Text style={styles.brandText}>
          CINE<Text style={{ color: Colors.primary }}>VAULT</Text>
        </Text>
      </View>

      <HeroCarousel />

      <ContinueWatchingRow />
      <MediaRow title="Popular Movies" mediaType="movie" path="/movie/popular" />
      <MediaRow title="Popular Series" mediaType="tv" path="/tv/popular" />
      <MediaRow title="Top Rated Movies" mediaType="movie" path="/movie/top_rated" />
      <MediaRow title="Action" mediaType="movie" path="/discover/movie" genreId={28} />
      <MediaRow title="Comedy" mediaType="movie" path="/discover/movie" genreId={35} />
      <MediaRow title="Horror" mediaType="movie" path="/discover/movie" genreId={27} />
      <MediaRow title="Animation" mediaType="movie" path="/discover/movie" genreId={16} />
      <MediaRow title="Drama Series" mediaType="tv" path="/discover/tv" genreId={18} />
      <MediaRow
        title="Sci-Fi & Fantasy Series"
        mediaType="tv"
        path="/discover/tv"
        genreId={10765}
      />
      <MediaRow title="On The Air" mediaType="tv" path="/tv/on_the_air" />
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
  brandOverlay: {
    position: "absolute",
    top: 48,
    left: 16,
    zIndex: 20,
    backgroundColor: "rgba(12, 13, 20, 0.65)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  brandText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
});
