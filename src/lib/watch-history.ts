import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth";
import { supabase } from "./supabase";

export type WatchMediaType = "movie" | "tv" | "anime";

export interface WatchHistoryItem {
  media_key: string;
  media_id: number;
  media_type: WatchMediaType;
  title: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
  season: number | null;
  episode: number | null;
  audio: "sub" | "dub" | null;
  watched_at: string;
}

export type RecordWatchInput = Omit<WatchHistoryItem, "media_key" | "watched_at">;

const STORAGE_PREFIX = "cinevault.watchHistory.";

function getLocalHistory(userId: string): WatchHistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchHistoryItem[]) : [];
  } catch {
    return [];
  }
}

function setLocalHistory(userId: string, items: WatchHistoryItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(items.slice(0, 20)));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatSeriesEpisodeTag(item: {
  media_type: WatchMediaType;
  season: number | null;
  episode: number | null;
}): string | undefined {
  if (item.media_type === "tv" && item.season != null && item.episode != null) {
    return `S${item.season} · E${item.episode}`;
  }
  if (item.media_type === "anime" && item.episode != null) {
    return `EP ${item.episode}`;
  }
  return undefined;
}

export function useWatchHistory() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  const { data: items = [], isPending } = useQuery({
    queryKey: ["watch-history", userId],
    enabled: Boolean(userId),
    staleTime: 60_000,
    queryFn: async (): Promise<WatchHistoryItem[]> => {
      if (!userId) return [];
      const cached = getLocalHistory(userId);
      if (!supabase) return cached;

      const { data, error } = await supabase
        .from("watch_history")
        .select(
          "media_key, media_id, media_type, title, poster, backdrop, rating, year, season, episode, audio, watched_at",
        )
        .eq("user_id", userId)
        .order("watched_at", { ascending: false })
        .limit(20);

      if (error || !data) {
        return cached;
      }

      const normalized: WatchHistoryItem[] = data.map((row) => ({
        media_key: String(row["media_key"]),
        media_id: Number(row["media_id"]),
        media_type: (row["media_type"] as WatchMediaType) ?? "movie",
        title: String(row["title"] ?? "Untitled"),
        poster: (row["poster"] as string | null) ?? null,
        backdrop: (row["backdrop"] as string | null) ?? null,
        rating: Number(row["rating"] ?? 0),
        year: String(row["year"] ?? ""),
        season: row["season"] != null ? Number(row["season"]) : null,
        episode: row["episode"] != null ? Number(row["episode"]) : null,
        audio: row["audio"] === "dub" ? "dub" : row["audio"] === "sub" ? "sub" : null,
        watched_at: String(row["watched_at"] ?? new Date().toISOString()),
      }));

      setLocalHistory(userId, normalized);
      return normalized;
    },
  });

  const recordWatch = useCallback(
    async (input: RecordWatchInput) => {
      if (!userId) return;
      const mediaKey = `${input.media_type}:${input.media_id}`;
      const entry: WatchHistoryItem = {
        ...input,
        media_key: mediaKey,
        watched_at: new Date().toISOString(),
      };

      const existing = getLocalHistory(userId).filter((i) => i.media_key !== mediaKey);
      const nextList = [entry, ...existing].slice(0, 20);
      setLocalHistory(userId, nextList);
      queryClient.setQueryData(["watch-history", userId], nextList);

      if (supabase) {
        await supabase.from("watch_history").upsert(
          {
            user_id: userId,
            media_key: mediaKey,
            media_id: input.media_id,
            media_type: input.media_type,
            title: input.title,
            poster: input.poster,
            backdrop: input.backdrop,
            rating: input.rating,
            year: input.year,
            season: input.season,
            episode: input.episode,
            audio: input.audio,
            watched_at: entry.watched_at,
          },
          { onConflict: "user_id,media_key" },
        );
      }
    },
    [queryClient, userId],
  );

  const removeWatch = useCallback(
    async (mediaKey: string) => {
      if (!userId) return;
      const nextList = getLocalHistory(userId).filter((i) => i.media_key !== mediaKey);
      setLocalHistory(userId, nextList);
      queryClient.setQueryData(["watch-history", userId], nextList);

      if (supabase) {
        await supabase
          .from("watch_history")
          .delete()
          .eq("user_id", userId)
          .eq("media_key", mediaKey);
      }
    },
    [queryClient, userId],
  );

  return {
    items,
    isPending: Boolean(userId) && isPending,
    isSignedIn: Boolean(userId),
    recordWatch,
    removeWatch,
  };
}
