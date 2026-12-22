import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import type { WatchMediaType } from "./watch-history";

export interface WatchlistItem {
  media_key: string;
  media_id: number;
  media_type: WatchMediaType;
  title: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
  added_at: string;
}

export type WatchlistInput = Omit<WatchlistItem, "media_key" | "added_at">;

const STORAGE_PREFIX = "cinevault.watchlist.";

function getLocalWatchlist(userId: string): WatchlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WatchlistItem[]) : [];
  } catch {
    return [];
  }
}

function setLocalWatchlist(userId: string, items: WatchlistItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(items.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}

export function useWatchlist() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;

  const { data: items = [], isPending } = useQuery({
    queryKey: ["watchlist", userId],
    enabled: Boolean(userId),
    staleTime: 60_000,
    queryFn: async (): Promise<WatchlistItem[]> => {
      if (!userId) return [];
      const cached = getLocalWatchlist(userId);
      if (!supabase) return cached;

      const { data, error } = await supabase
        .from("watchlist")
        .select("media_key, media_id, media_type, title, poster, backdrop, rating, year, added_at")
        .eq("user_id", userId)
        .order("added_at", { ascending: false })
        .limit(50);

      if (error || !data) {
        return cached;
      }

      const normalized: WatchlistItem[] = data.map((row) => ({
        media_key: String(row["media_key"]),
        media_id: Number(row["media_id"]),
        media_type: (row["media_type"] as WatchMediaType) ?? "movie",
        title: String(row["title"] ?? "Untitled"),
        poster: (row["poster"] as string | null) ?? null,
        backdrop: (row["backdrop"] as string | null) ?? null,
        rating: Number(row["rating"] ?? 0),
        year: String(row["year"] ?? ""),
        added_at: String(row["added_at"] ?? new Date().toISOString()),
      }));

      setLocalWatchlist(userId, normalized);
      return normalized;
    },
  });

  const isInWatchlist = useCallback(
    (mediaType: WatchMediaType, mediaId: number) => {
      const key = `${mediaType}:${mediaId}`;
      return items.some((i) => i.media_key === key);
    },
    [items],
  );

  const removeFromWatchlist = useCallback(
    async (mediaKey: string) => {
      if (!userId) return;
      const nextList = getLocalWatchlist(userId).filter((i) => i.media_key !== mediaKey);
      setLocalWatchlist(userId, nextList);
      queryClient.setQueryData(["watchlist", userId], nextList);

      if (supabase) {
        await supabase.from("watchlist").delete().eq("user_id", userId).eq("media_key", mediaKey);
      }
    },
    [queryClient, userId],
  );

  const toggleWatchlist = useCallback(
    async (input: WatchlistInput): Promise<boolean> => {
      if (!userId) return false;
      const mediaKey = `${input.media_type}:${input.media_id}`;
      const exists = items.some((i) => i.media_key === mediaKey);

      if (exists) {
        await removeFromWatchlist(mediaKey);
        return false;
      }

      const entry: WatchlistItem = {
        ...input,
        media_key: mediaKey,
        added_at: new Date().toISOString(),
      };

      const nextList = [
        entry,
        ...getLocalWatchlist(userId).filter((i) => i.media_key !== mediaKey),
      ];
      setLocalWatchlist(userId, nextList);
      queryClient.setQueryData(["watchlist", userId], nextList);

      if (supabase) {
        await supabase.from("watchlist").upsert(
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
            added_at: entry.added_at,
          },
          { onConflict: "user_id,media_key" },
        );
      }

      return true;
    },
    [items, queryClient, removeFromWatchlist, userId],
  );

  return {
    items,
    isPending: Boolean(userId) && isPending,
    isSignedIn: Boolean(userId),
    isInWatchlist,
    toggleWatchlist,
    removeFromWatchlist,
  };
}
