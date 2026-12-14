import { Link } from "@tanstack/react-router";
import { Play, Star } from "lucide-react";
import type { MediaItem } from "@/lib/tmdb.functions";
import { cn } from "@/lib/utils";

export function MediaCard({ item, fluid = false }: { item: MediaItem; fluid?: boolean }) {
  return (
    <Link
      to="/title/$mediaType/$id"
      params={{ mediaType: item.mediaType, id: String(item.id) }}
      className={cn("group block", fluid ? "w-full" : "w-[152px] shrink-0 sm:w-[184px]")}
    >
      <div className="poster-shadow relative aspect-[2/3] overflow-hidden rounded-xl bg-muted ring-1 ring-white/10 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:ring-primary/60">
        {item.poster ? (
          <img
            src={item.poster}
            alt={`${item.title} poster`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center px-3 text-center text-xs text-muted-foreground">
            {item.title}
          </div>
        )}

        {/* Hover cinematic overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
          <span className="flex size-12 scale-90 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-300 group-hover:scale-100">
            <Play className="ml-0.5 size-5 fill-current" />
          </span>
        </div>

        {/* Media badge & rating */}
        <span className="absolute left-2 top-2 rounded-md border border-white/10 bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground/90 backdrop-blur-md">
          {item.mediaType === "tv" ? "Series" : "Movie"}
        </span>

        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-white/10 bg-black/75 px-1.5 py-0.5 text-xs font-semibold tabular-nums backdrop-blur-md">
          <Star className="size-3 fill-primary text-primary" />
          {item.rating.toFixed(1)}
        </span>
      </div>

      <p className="mt-2.5 line-clamp-1 text-sm font-semibold tracking-tight transition-colors group-hover:text-primary">
        {item.title}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
        {item.year || "—"} · {item.mediaType === "tv" ? "TV Series" : "Movie"}
      </p>
    </Link>
  );
}
