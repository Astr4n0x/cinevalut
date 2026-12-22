import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Play, Star } from "lucide-react";
import { useRef } from "react";
import {
  formatSeriesEpisodeTag,
  useWatchHistory,
  type WatchHistoryItem,
} from "@/lib/watch-history";

function getResumeTarget(item: WatchHistoryItem) {
  if (item.media_type === "anime") {
    return {
      to: "/anime/watch/$id" as const,
      params: { id: String(item.media_id) },
      search: { ep: item.episode ?? 1, audio: item.audio ?? ("sub" as const), ani: undefined },
    };
  }
  return {
    to: "/watch/$mediaType/$id" as const,
    params: { mediaType: item.media_type, id: String(item.media_id) },
    search: {
      server: undefined,
      season: item.media_type === "tv" ? (item.season ?? 1) : undefined,
      episode: item.media_type === "tv" ? (item.episode ?? 1) : undefined,
    },
  };
}

export function RecentWatchedRow() {
  const { items, isSignedIn } = useWatchHistory();
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (!isSignedIn || items.length === 0) return null;

  const scroll = (dir: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-8 md:px-8">
      <div className="mb-3 flex items-end justify-between">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Continue Watching
          </span>
          <h2 className="text-2xl tracking-wide text-foreground md:text-3xl">Recently Watched</h2>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll Recently Watched left"
            className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll Recently Watched right"
            className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-4 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => {
          const tag = formatSeriesEpisodeTag(item);
          const target = getResumeTarget(item);
          return (
            <Link
              key={item.media_key}
              to={target.to}
              params={target.params}
              search={target.search}
              className="group relative w-[160px] shrink-0 sm:w-[185px]"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-card ring-1 ring-white/10 transition-transform duration-200 group-hover:scale-[1.03] group-hover:ring-primary/60">
                {item.poster ? (
                  <img
                    src={item.poster}
                    alt={item.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-3 text-center text-xs text-muted-foreground">
                    {item.title}
                  </div>
                )}

                {tag && (
                  <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-primary-foreground shadow">
                    {tag}
                  </span>
                )}

                {item.rating > 0 && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-amber-400">
                    <Star className="size-3 fill-amber-400" />
                    {item.rating.toFixed(1)}
                  </span>
                )}

                <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-2.5 opacity-0 transition-opacity group-hover:opacity-100">
                  <Play className="size-3.5 fill-primary text-primary" />
                  <span className="text-xs font-semibold text-white">Resume</span>
                </div>
              </div>
              <p className="mt-2 truncate text-sm font-semibold text-foreground">{item.title}</p>
              <p className="text-xs text-muted-foreground">
                {tag ? `${tag} · ` : ""}
                {item.media_type === "tv"
                  ? "Series"
                  : item.media_type === "anime"
                    ? "Anime"
                    : "Movie"}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
