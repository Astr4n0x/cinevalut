import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { EmbedPlayer } from "@/components/EmbedPlayer";
import { fetchAnimeDetail, fetchAnimeStream, type AnimeAudioType } from "@/lib/anime";
import { Colors } from "@/lib/theme";
import { useWatchHistory } from "@/lib/watch-history";

export default function AnimeWatchScreen() {
  const { id, ep, audio: audioParam } = useLocalSearchParams<{
    id: string;
    ep?: string;
    audio?: string;
  }>();
  const numericId = Number(id);

  const [episode, setEpisode] = useState(Math.max(1, Number(ep) || 1));
  const [audio, setAudio] = useState<AnimeAudioType>(audioParam === "dub" ? "dub" : "sub");
  const [serverIndex, setServerIndex] = useState(0);
  const [blockRedirects, setBlockRedirects] = useState(true);

  const { recordWatch } = useWatchHistory();

  const { data: detail } = useQuery({
    queryKey: ["anime-detail", numericId],
    queryFn: () => fetchAnimeDetail(numericId),
    enabled: Number.isFinite(numericId),
  });

  const { data: stream, isPending: streamLoading } = useQuery({
    queryKey: ["anime-stream", numericId, detail?.malId, episode, audio],
    queryFn: () =>
      fetchAnimeStream({
        aniId: numericId,
        malId: detail?.malId ?? null,
        episode,
        audio,
      }),
    enabled: Number.isFinite(numericId),
  });

  useEffect(() => {
    setServerIndex(0);
  }, [episode, audio]);

  useEffect(() => {
    if (!detail) return;
    void recordWatch({
      media_id: detail.id,
      media_type: "anime",
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.banner,
      rating: detail.rating ?? 0,
      year: detail.year,
      season: null,
      episode,
      audio,
    });
  }, [audio, detail, episode, recordWatch]);

  const servers = stream?.servers ?? [];
  const activeServer = servers[serverIndex] ?? servers[0];
  const totalEp = stream?.totalEpisodes ?? detail?.episodes ?? 24;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {streamLoading ? (
        <View style={styles.playerLoading}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Finding anime stream...</Text>
        </View>
      ) : activeServer ? (
        <EmbedPlayer
          embedUrl={activeServer.embedUrl}
          blockRedirects={blockRedirects}
          onToggleBlockRedirects={() => setBlockRedirects((v) => !v)}
        />
      ) : (
        <View style={styles.playerLoading}>
          <Text style={styles.loadingText}>No stream available for this episode/audio.</Text>
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.title}>{detail?.title ?? "Loading..."}</Text>
        <Text style={styles.subtitle}>
          Episode {episode} · {audio.toUpperCase()}
        </Text>

        <View style={styles.audioRow}>
          {(["sub", "dub"] as const).map((a) => {
            const active = audio === a;
            return (
              <Pressable
                key={a}
                onPress={() => setAudio(a)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {a.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {servers.length > 0 && (
          <>
            <Text style={styles.sectionLabel}>Server</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {servers.map((srv, idx) => {
                const active = idx === serverIndex;
                return (
                  <Pressable
                    key={srv.id}
                    onPress={() => setServerIndex(idx)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {srv.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        )}

        <Text style={styles.sectionLabel}>Episodes</Text>
        <View style={styles.epGrid}>
          {Array.from({ length: Math.min(totalEp, 60) }, (_, i) => i + 1).map((epNum) => {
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
  playerLoading: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingText: {
    color: Colors.muted,
    fontSize: 13,
  },
  body: {
    padding: 16,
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
  audioRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 8,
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
