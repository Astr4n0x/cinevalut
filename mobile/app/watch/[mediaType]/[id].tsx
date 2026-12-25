import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmbedPlayer } from "@/components/EmbedPlayer";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  buildDownloadUrl,
  getEmbedServer,
  isValidServerId,
  type MediaKind,
} from "@/lib/servers";
import { Colors } from "@/lib/theme";
import { fetchDetail, fetchTvSeasons } from "@/lib/tmdb";
import { useWatchHistory } from "@/lib/watch-history";

export default function WatchScreen() {
  const { mediaType, id, season: sParam, episode: eParam } = useLocalSearchParams<{
    mediaType: string;
    id: string;
    season?: string;
    episode?: string;
  }>();

  const normalizedType: MediaKind = mediaType === "tv" ? "tv" : "movie";
  const isTV = normalizedType === "tv";
  const numericId = Number(id);

  const [serverId, setServerId] = useState(DEFAULT_SERVER_ID);
  const [season, setSeason] = useState(Math.max(1, Number(sParam) || 1));
  const [episode, setEpisode] = useState(Math.max(1, Number(eParam) || 1));
  const [blockRedirects, setBlockRedirects] = useState(true);

  const { recordWatch } = useWatchHistory();

  useEffect(() => {
    void AsyncStorage.getItem(SERVER_STORAGE_KEY).then((saved) => {
      if (saved && isValidServerId(saved)) {
        setServerId(saved);
      }
    });
  }, []);

  const { data: detail } = useQuery({
    queryKey: ["tmdb-detail", normalizedType, numericId],
    queryFn: () => fetchDetail(normalizedType, numericId),
    enabled: Number.isFinite(numericId),
  });

  const { data: seasons = [] } = useQuery({
    queryKey: ["tmdb-seasons", numericId],
    queryFn: () => fetchTvSeasons(numericId),
    enabled: isTV && Number.isFinite(numericId),
  });

  useEffect(() => {
    if (!detail) return;
    void recordWatch({
      media_id: detail.id,
      media_type: normalizedType,
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.backdrop,
      rating: detail.rating,
      year: detail.year,
      season: isTV ? season : null,
      episode: isTV ? episode : null,
      audio: null,
    });
  }, [detail, episode, isTV, normalizedType, recordWatch, season]);

  const currentServer = useMemo(() => getEmbedServer(serverId), [serverId]);
  const embedUrl = useMemo(
    () =>
      currentServer.buildUrl({
        mediaType: normalizedType,
        id: String(numericId),
        season,
        episode,
      }),
    [currentServer, episode, normalizedType, numericId, season],
  );

  const currentSeasonInfo = seasons.find((s) => s.number === season);
  const episodeCount = currentSeasonInfo?.episodeCount ?? 24;

  const selectServer = (nextId: string) => {
    setServerId(nextId);
    void AsyncStorage.setItem(SERVER_STORAGE_KEY, nextId);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <EmbedPlayer
        embedUrl={embedUrl}
        blockRedirects={blockRedirects}
        onToggleBlockRedirects={() => setBlockRedirects((v) => !v)}
      />

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{detail?.title ?? "Loading..."}</Text>
            {isTV && (
              <Text style={styles.subtitle}>
                Season {season} · Episode {episode}
              </Text>
            )}
          </View>
          <Pressable
            style={styles.downloadBtn}
            onPress={() =>
              void WebBrowser.openBrowserAsync(
                buildDownloadUrl({
                  mediaType: normalizedType,
                  id: String(numericId),
                  season,
                  episode,
                }),
              )
            }
          >
            <Ionicons name="download-outline" size={16} color={Colors.text} />
            <Text style={styles.downloadText}>Download</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionLabel}>Streaming Server</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {EMBED_SERVERS.map((srv) => {
            const active = srv.id === serverId;
            return (
              <Pressable
                key={srv.id}
                onPress={() => selectServer(srv.id)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{srv.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {isTV && (
          <>
            <View style={styles.epHeader}>
              <Text style={styles.sectionLabel}>Season</Text>
              <View style={styles.navBtns}>
                <Pressable
                  disabled={episode <= 1}
                  onPress={() => setEpisode((e) => Math.max(1, e - 1))}
                  style={[styles.navBtn, episode <= 1 && { opacity: 0.4 }]}
                >
                  <Ionicons name="chevron-back" size={16} color={Colors.text} />
                  <Text style={styles.navBtnText}>Prev</Text>
                </Pressable>
                <Pressable
                  disabled={episode >= episodeCount}
                  onPress={() => setEpisode((e) => Math.min(episodeCount, e + 1))}
                  style={[styles.navBtn, episode >= episodeCount && { opacity: 0.4 }]}
                >
                  <Text style={styles.navBtnText}>Next</Text>
                  <Ionicons name="chevron-forward" size={16} color={Colors.text} />
                </Pressable>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
              {(seasons.length > 0 ? seasons : [{ number: 1, name: "Season 1", episodeCount: 24 }]).map(
                (s) => {
                  const active = s.number === season;
                  return (
                    <Pressable
                      key={s.number}
                      onPress={() => {
                        setSeason(s.number);
                        setEpisode(1);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        S{s.number}
                      </Text>
                    </Pressable>
                  );
                },
              )}
            </ScrollView>

            <Text style={styles.sectionLabel}>Episodes</Text>
            <View style={styles.epGrid}>
              {Array.from({ length: episodeCount }, (_, i) => i + 1).map((epNum) => {
                const active = epNum === episode;
                return (
                  <Pressable
                    key={epNum}
                    onPress={() => setEpisode(epNum)}
                    style={[styles.epBtn, active && styles.epBtnActive]}
                  >
                    <Text style={[styles.epText, active && styles.epTextActive]}>{epNum}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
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
  body: {
    padding: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  downloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  downloadText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  title: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: "800",
  },
  subtitle: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: "row",
  },
  chip: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
  },
  chipTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
  epHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  navBtns: {
    flexDirection: "row",
    gap: 8,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.elevated,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  navBtnText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "700",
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
  epBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  epText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  epTextActive: {
    color: Colors.primaryForeground,
    fontWeight: "800",
  },
});
