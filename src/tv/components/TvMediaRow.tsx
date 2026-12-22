import { memo, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getList, type MediaItem, type MediaType } from "@/lib/tmdb.functions";
import type { AnimeItem } from "@/lib/anime.functions";
import { useTvFocusable } from "@/tv/focus";

export interface TvCardData {
  key: string;
  id: number;
  kind: "movie" | "tv" | "anime";
  title: string;
  poster: string | null;
  rating: number;
  subtitle: string;
  tag?: string | undefined;
  season?: number | null | undefined;
  episode?: number | null | undefined;
  audio?: "sub" | "dub" | null | undefined;
}

export function mediaItemToTvCard(item: MediaItem): TvCardData {
  return {
    key: `${item.mediaType}-${item.id}`,
    id: item.id,
    kind: item.mediaType,
    title: item.title,
    poster: item.poster,
    rating: item.rating,
    subtitle: [item.year, item.mediaType === "tv" ? "Series" : "Movie"].filter(Boolean).join(" · "),
  };
}

export function animeItemToTvCard(item: AnimeItem): TvCardData {
  return {
    key: `anime-${item.id}`,
    id: item.id,
    kind: "anime",
    title: item.title,
    poster: item.poster,
    rating: item.rating,
    subtitle: [item.year, item.format || "Anime", item.episodes ? `${item.episodes} Ep` : ""]
      .filter(Boolean)
      .join(" · "),
  };
}

const TvPosterCard = memo(function TvPosterCard({
  item,
  rowId,
  autoFocus,
}: {
  item: TvCardData;
  rowId: string;
  autoFocus?: boolean | undefined;
}) {
  const navigate = useNavigate();

  const handleOpen = () => {
    if (item.kind === "anime") {
      if (item.episode) {
        void navigate({
          to: "/tv/anime-watch/$id",
          params: { id: String(item.id) },
          search: { ep: item.episode, audio: item.audio ?? "sub" },
        });
      } else {
        void navigate({
          to: "/tv/anime-detail/$id",
          params: { id: String(item.id) },
        });
      }
    } else if (item.season || item.episode || item.tag) {
      void navigate({
        to: "/tv/watch/$mediaType/$id",
        params: { mediaType: item.kind, id: String(item.id) },
        search: {
          season: item.kind === "tv" ? (item.season ?? 1) : undefined,
          episode: item.kind === "tv" ? (item.episode ?? 1) : undefined,
        },
      });
    } else {
      void navigate({
        to: "/tv/title/$mediaType/$id",
        params: { mediaType: item.kind, id: String(item.id) },
      });
    }
  };

  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id: `${rowId}-card-${item.key}`,
    group: "row",
    rowGroup: rowId,
    autoFocus,
    onSelect: handleOpen,
  });

  return (
    <button ref={ref} type="button" className="tv-card" {...focusProps}>
      <div className="tv-card-poster-wrap">
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.title}
            className="tv-card-poster"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              fontSize: 14,
              padding: 12,
              textAlign: "center",
            }}
          >
            {item.title}
          </div>
        )}
        {item.tag && <span className="tv-card-tag">{item.tag}</span>}
        {item.rating > 0 && <span className="tv-card-badge">★ {item.rating.toFixed(1)}</span>}
      </div>
      <div className="tv-card-body">
        <p className="tv-card-title">{item.title}</p>
        <p className="tv-card-sub">{item.subtitle || "CineVault"}</p>
      </div>
    </button>
  );
});

export function TvStaticRow({
  rowId,
  title,
  items,
  isPending,
  isError,
  onRetry,
  autoFocusFirst,
}: {
  rowId: string;
  title: string;
  items: TvCardData[];
  isPending?: boolean | undefined;
  isError?: boolean | undefined;
  onRetry?: (() => void) | undefined;
  autoFocusFirst?: boolean | undefined;
}) {
  if (!isPending && !isError && items.length === 0) return null;

  return (
    <section className="tv-row">
      <h2 className="tv-row-title">{title}</h2>
      {isPending ? (
        <div className="tv-skeleton-row">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="tv-skeleton-card" />
          ))}
        </div>
      ) : isError ? (
        <div style={{ padding: "12px 56px", color: "#94a3b8", fontSize: 16 }}>
          <span>Could not load {title}.</span>
          {onRetry && <TvRetryButton id={`${rowId}-retry`} onRetry={onRetry} />}
        </div>
      ) : (
        <div className="tv-row-track" data-tv-row-scroll="true">
          {items.slice(0, 10).map((item, idx) => (
            <TvPosterCard
              key={item.key}
              item={item}
              rowId={rowId}
              autoFocus={Boolean(autoFocusFirst && idx === 0)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function TvRetryButton({ id, onRetry }: { id: string; onRetry: () => void }) {
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id,
    group: "row",
    onSelect: onRetry,
  });
  return (
    <button
      ref={ref}
      type="button"
      className="tv-player-btn"
      style={{ marginLeft: 16 }}
      {...focusProps}
    >
      Retry
    </button>
  );
}

export function TvTmdbRow({
  rowId,
  title,
  mediaType,
  path,
  genreId,
}: {
  rowId: string;
  title: string;
  mediaType: MediaType;
  path: string;
  genreId?: number | undefined;
}) {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || shouldLoad) return;
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "150px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  const fetchList = useServerFn(getList);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tv-list", mediaType, path, genreId ?? "all"],
    queryFn: () => fetchList({ data: { mediaType, path, genreId } }),
    enabled: shouldLoad,
    staleTime: 10 * 60_000,
    retry: 2,
  });

  const items = (data?.items ?? []).map(mediaItemToTvCard);

  return (
    <div ref={sentinelRef}>
      <TvStaticRow
        rowId={rowId}
        title={title}
        items={items}
        isPending={!shouldLoad || isPending}
        isError={isError}
        onRetry={() => {
          void refetch();
        }}
      />
    </div>
  );
}
