import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "@/lib/theme";

interface PosterCardProps {
  title: string;
  poster: string | null;
  rating?: number | null;
  year?: string;
  badge?: string;
  width?: number;
  onPress: () => void;
  onRemove?: () => void;
}

export function PosterCard({
  title,
  poster,
  rating,
  year,
  badge,
  width = 132,
  onPress,
  onRemove,
}: PosterCardProps) {
  const height = Math.round(width * 1.5);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.container, { width, opacity: pressed ? 0.8 : 1 }]}
    >
      <View style={[styles.posterWrap, { width, height }]}>
        {poster ? (
          <Image source={{ uri: poster }} style={styles.poster} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="film-outline" size={28} color={Colors.muted} />
          </View>
        )}

        {rating != null && rating > 0 && (
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={10} color={Colors.primary} />
            <Text style={styles.ratingText}>{rating.toFixed(1)}</Text>
          </View>
        )}

        {badge && (
          <View style={styles.epBadge}>
            <Text style={styles.epBadgeText}>{badge}</Text>
          </View>
        )}

        {onRemove && (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            hitSlop={8}
            style={styles.removeBtn}
          >
            <Ionicons name="close" size={14} color={Colors.text} />
          </Pressable>
        )}
      </View>

      <Text numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {year ? <Text style={styles.year}>{year}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginRight: 12,
  },
  posterWrap: {
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  poster: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.elevated,
  },
  ratingBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(12, 13, 20, 0.84)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: "700",
  },
  epBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  epBadgeText: {
    color: Colors.primaryForeground,
    fontSize: 10,
    fontWeight: "800",
  },
  removeBtn: {
    position: "absolute",
    top: 6,
    left: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(12, 13, 20, 0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 7,
  },
  year: {
    color: Colors.muted,
    fontSize: 11,
    marginTop: 2,
  },
});
