import { Info, Play, Star } from "lucide-react";
import { useTvFocusable } from "@/tv/focus";

export interface TvHeroData {
  id: number;
  kind: "movie" | "tv" | "anime";
  title: string;
  overview: string;
  backdrop: string | null;
  rating: number;
  year: string;
  extraLabel?: string;
}

export function TvHeroBanner({
  item,
  onWatch,
  onDetails,
  isPending,
}: {
  item: TvHeroData | null | undefined;
  onWatch: (item: TvHeroData) => void;
  onDetails: (item: TvHeroData) => void;
  isPending?: boolean;
}) {
  const watchBtn = useTvFocusable<HTMLButtonElement>({
    id: "tv-hero-watch",
    group: "hero",
    rowGroup: "tv-hero-actions",
    autoFocus: true,
    disabled: !item,
    onSelect: () => {
      if (item) onWatch(item);
    },
  });

  const infoBtn = useTvFocusable<HTMLButtonElement>({
    id: "tv-hero-details",
    group: "hero",
    rowGroup: "tv-hero-actions",
    disabled: !item,
    onSelect: () => {
      if (item) onDetails(item);
    },
  });

  if (isPending || !item) {
    return (
      <section className="tv-hero">
        <div className="tv-hero-grad-bottom" />
        <div className="tv-hero-content">
          <div
            style={{
              width: 180,
              height: 22,
              backgroundColor: "#1b2132",
              borderRadius: 6,
              marginBottom: 14,
            }}
          />
          <div
            style={{
              width: 460,
              height: 52,
              backgroundColor: "#1b2132",
              borderRadius: 8,
              marginBottom: 16,
            }}
          />
          <div
            style={{
              width: 560,
              height: 64,
              backgroundColor: "#161b28",
              borderRadius: 8,
            }}
          />
        </div>
      </section>
    );
  }

  const kindLabel = item.kind === "anime" ? "Anime" : item.kind === "tv" ? "TV Series" : "Movie";

  const backdropUrl = item.backdrop ? item.backdrop.replace("/t/p/original/", "/t/p/w1280/") : null;

  return (
    <section className="tv-hero">
      {backdropUrl && (
        <img src={backdropUrl} alt={item.title} className="tv-hero-bg" decoding="async" />
      )}
      <div className="tv-hero-grad-bottom" />
      <div className="tv-hero-grad-left" />

      <div className="tv-hero-content">
        <div className="tv-hero-meta">
          <span className="tv-hero-meta-item">{kindLabel}</span>
          {item.rating > 0 && (
            <span className="tv-hero-meta-item">
              <Star
                style={{ width: 16, height: 16, marginRight: 5, fill: "#eab308", color: "#eab308" }}
              />
              {item.rating.toFixed(1)}
            </span>
          )}
          {item.year && <span className="tv-hero-meta-item">{item.year}</span>}
          {item.extraLabel && <span className="tv-hero-meta-item">{item.extraLabel}</span>}
        </div>

        <h1 className="tv-hero-title">{item.title}</h1>
        {item.overview && <p className="tv-hero-desc">{item.overview}</p>}

        <div className="tv-hero-actions">
          <button
            ref={watchBtn.ref}
            type="button"
            className="tv-btn tv-btn-primary"
            {...watchBtn.focusProps}
          >
            <Play className="tv-btn-icon" style={{ fill: "#090b10" }} />
            <span>Watch Now</span>
          </button>

          <button
            ref={infoBtn.ref}
            type="button"
            className="tv-btn tv-btn-secondary"
            {...infoBtn.focusProps}
          >
            <Info className="tv-btn-icon" />
            <span>More Details</span>
          </button>
        </div>
      </div>
    </section>
  );
}
