import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Colors } from "@/lib/theme";
import { fetchTrending, type MediaItem } from "@/lib/tmdb";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const HERO_HEIGHT = 430;

export function HeroCarousel() {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList<MediaItem>>(null);
  const isDraggingRef = useRef(false);

  const { data: items = [], isPending } = useQuery({
    queryKey: ["tmdb-trending"],
    queryFn: fetchTrending,
    staleTime: 1000 * 60 * 15,
  });

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % items.length;
        flatListRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (isPending || items.length === 0) {
    return <View style={styles.skeleton} />;
  }

  return (
    <View style={styles.wrapper}>
      <FlatList
        ref={flatListRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        data={items}
        keyExtractor={(item) => `${item.mediaType}-${item.id}`}
        getItemLayout={(_data, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onMomentumScrollEnd={(e) => {
          isDraggingRef.current = false;
          const next = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
          setActiveIndex(next);
        }}
        renderItem={({ item }: { item: MediaItem }) => (
          <View style={styles.slide}>
            {item.backdrop || item.poster ? (
              <Image
                source={{ uri: item.backdrop ?? item.poster ?? "" }}
                style={styles.backdrop}
                resizeMode="cover"
              />
            ) : null}

            <LinearGradient
              colors={["rgba(12,13,20,0.25)", "rgba(12,13,20,0.55)", Colors.background]}
              locations={[0, 0.55, 1]}
              style={styles.gradient}
            />

            <View style={styles.content}>
              <View style={styles.metaRow}>
                <View style={styles.typePill}>
                  <Text style={styles.typeText}>
                    {item.mediaType === "tv" ? "SERIES" : "MOVIE"}
                  </Text>
                </View>
                {item.rating > 0 && (
                  <View style={styles.ratingRow}>
                    <Ionicons name="star" size={13} color={Colors.primary} />
                    <Text style={styles.metaText}>{item.rating.toFixed(1)}</Text>
                  </View>
                )}
                {item.year ? <Text style={styles.metaText}>{item.year}</Text> : null}
              </View>

              <Text numberOfLines={2} style={styles.title}>
                {item.title}
              </Text>

              <Text numberOfLines={2} style={styles.overview}>
                {item.overview}
              </Text>

              <View style={styles.actions}>
                <Pressable
                  style={({ pressed }) => [styles.watchBtn, pressed && { opacity: 0.85 }]}
                  onPress={() =>
                    router.push({
                      pathname: "/watch/[mediaType]/[id]",
                      params: { mediaType: item.mediaType, id: String(item.id) },
                    })
                  }
                >
                  <Ionicons name="play" size={16} color={Colors.primaryForeground} />
                  <Text style={styles.watchBtnText}>Watch Now</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [styles.infoBtn, pressed && { opacity: 0.85 }]}
                  onPress={() =>
                    router.push({
                      pathname: "/title/[mediaType]/[id]",
                      params: { mediaType: item.mediaType, id: String(item.id) },
                    })
                  }
                >
                  <Ionicons name="information-circle-outline" size={18} color={Colors.text} />
                  <Text style={styles.infoBtnText}>Details</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />

      <View style={styles.dots}>
        {items.map((item, idx) => (
          <View
            key={item.id}
            style={[styles.dot, idx === activeIndex && styles.dotActive]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
  },
  skeleton: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    backgroundColor: Colors.card,
  },
  slide: {
    width: SCREEN_WIDTH,
    height: HERO_HEIGHT,
    position: "relative",
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  gradient: {
    ...StyleSheet.absoluteFill,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  typePill: {
    backgroundColor: "rgba(234, 179, 8, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.45)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typeText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  overview: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
  },
  watchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  watchBtnText: {
    color: Colors.primaryForeground,
    fontSize: 14,
    fontWeight: "800",
  },
  infoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  infoBtnText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  dots: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.primary,
  },
});
