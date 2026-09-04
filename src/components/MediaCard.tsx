import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { MediaItem } from "@/lib/tmdb.functions";

export function MediaCard({ item }: { item: MediaItem }) {
  return (
    <Link
      to="/title/$mediaType/$id"
      params={{ mediaType: item.mediaType, id: String(item.id) }}
      className="group block w-[150px] shrink-0 sm:w-[180px]"
    >
      <div className="poster-shadow relative aspect-[2/3] overflow-hidden rounded-lg bg-muted ring-1 ring-border transition-transform duration-300 group-hover:-translate-y-1 group-hover:ring-primary/60">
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
        <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-background/80 px-1.5 py-0.5 text-xs font-medium backdrop-blur">
          <Star className="size-3 fill-primary text-primary" />
          {item.rating.toFixed(1)}
        </span>
      </div>
      <p className="mt-2 line-clamp-1 text-sm font-medium">{item.title}</p>
      <p className="text-xs text-muted-foreground">
        {item.year} · {item.mediaType === "tv" ? "Series" : "Movie"}
      </p>
    </Link>
  );
}
