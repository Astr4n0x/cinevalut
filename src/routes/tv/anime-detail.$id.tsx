import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Bookmark, Check, Play, Star } from "lucide-react";
import { getAnimeDetail } from "@/lib/anime.functions";
import { useWatchlist } from "@/lib/watchlist";
import { useTvFocusable } from "@/tv/focus";

export const Route = createFileRoute("/tv/anime-detail/$id")({
  component: TvAnimeDetailPage,
});

function TvAnimeDetailBtn({
  id,
  className,
  autoFocus,
  onSelect,
  children,
}: {
  id: string;
  className: string;
  autoFocus?: boolean | undefined;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id,
    group: "detail",
    autoFocus,
    onSelect,
  });

  return (
    <button ref={ref} type="button" className={className} {...focusProps}>
      {children}
    </button>
  );
}

function TvAnimeDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const idNum = Number(id);
  const fetchDetail = useServerFn(getAnimeDetail);
  const { isSignedIn, isInWatchlist, toggleWatchlist } = useWatchlist();

  const { data, isPending, isError } = useQuery({
    queryKey: ["tv-anime-detail", id],
    queryFn: () => fetchDetail({ data: { id: idNum } }),
    enabled: Number.isFinite(idNum) && idNum > 0,
    staleTime: 10 * 60_000,
  });

  if (isPending) {
    return (
      <div className="tv-detail-inner">
        <div style={{ width: 420, height: 48, backgroundColor: "#161b28", borderRadius: 10 }} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="tv-detail-inner">
        <h1 className="tv-detail-title">Anime Unavailable</h1>
        <p className="tv-detail-overview">Could not load details for this anime.</p>
        <TvAnimeDetailBtn
          id="tv-anime-back-err"
          className="tv-btn tv-btn-primary"
          autoFocus
          onSelect={() => window.history.back()}
        >
          <ArrowLeft className="tv-btn-icon" />
          <span>Go Back</span>
        </TvAnimeDetailBtn>
      </div>
    );
  }

  const epCount = Math.min(data.episodes ?? data.episodeTitles.length ?? 12, 24);
  const episodes = Array.from({ length: Math.max(epCount, 1) }, (_, i) => i + 1);

  return (
    <div className="tv-detail-page">
      {(data.backdrop || data.poster) && (
        <img
          src={data.backdrop ?? data.poster ?? ""}
          alt={data.title}
          className="tv-detail-backdrop"
          decoding="async"
        />
      )}
      <div className="tv-detail-overlay" />

      <div className="tv-detail-inner">
        <div className="tv-detail-top">
          {data.poster && (
            <img src={data.poster} alt={data.title} className="tv-detail-poster" decoding="async" />
          )}

          <div className="tv-detail-info">
            <div className="tv-detail-badges">
              <span className="tv-detail-badge is-gold">{data.format || "Anime"}</span>
              {data.rating > 0 && (
                <span className="tv-detail-badge">
                  <Star
                    style={{
                      width: 14,
                      height: 14,
                      marginRight: 5,
                      verticalAlign: "-2px",
                      fill: "#eab308",
                      color: "#eab308",
                    }}
                  />
                  {data.rating.toFixed(1)}
                </span>
              )}
              {data.year && <span className="tv-detail-badge">{data.year}</span>}
              {data.status && <span className="tv-detail-badge">{data.status}</span>}
              {data.episodes && <span className="tv-detail-badge">{data.episodes} Episodes</span>}
              {(data.genres ?? []).slice(0, 4).map((g) => (
                <span key={g} className="tv-detail-badge">
                  {g}
                </span>
              ))}
            </div>

            <h1 className="tv-detail-title">{data.title}</h1>
            {data.overview && <p className="tv-detail-overview">{data.overview}</p>}

            <div className="tv-hero-actions">
              <TvAnimeDetailBtn
                id="tv-anime-watch-sub"
                className="tv-btn tv-btn-primary"
                autoFocus
                onSelect={() => {
                  void navigate({
                    to: "/tv/anime-watch/$id",
                    params: { id },
                    search: { ep: 1, audio: "sub" },
                  });
                }}
              >
                <Play className="tv-btn-icon" style={{ fill: "#090b10" }} />
                <span>Watch Sub (Ep 1)</span>
              </TvAnimeDetailBtn>

              <TvAnimeDetailBtn
                id="tv-anime-watch-dub"
                className="tv-btn tv-btn-secondary"
                onSelect={() => {
                  void navigate({
                    to: "/tv/anime-watch/$id",
                    params: { id },
                    search: { ep: 1, audio: "dub" },
                  });
                }}
              >
                <Play className="tv-btn-icon" />
                <span>Watch Dub (Ep 1)</span>
              </TvAnimeDetailBtn>

              <TvAnimeDetailBtn
                id="tv-anime-watchlist"
                className={`tv-btn ${isInWatchlist("anime", data.id) ? "tv-btn-primary" : "tv-btn-secondary"}`}
                onSelect={() => {
                  if (!isSignedIn) {
                    void navigate({ to: "/tv/account" });
                    return;
                  }
                  void toggleWatchlist({
                    media_id: data.id,
                    media_type: "anime",
                    title: data.title,
                    poster: data.poster,
                    backdrop: data.backdrop,
                    rating: data.rating,
                    year: data.year,
                  });
                }}
              >
                {isInWatchlist("anime", data.id) ? (
                  <>
                    <Check className="tv-btn-icon" style={{ color: "#090b10" }} />
                    <span>In Want to Watch</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="tv-btn-icon" />
                    <span>Want to Watch</span>
                  </>
                )}
              </TvAnimeDetailBtn>

              <TvAnimeDetailBtn
                id="tv-anime-back"
                className="tv-btn tv-btn-secondary"
                onSelect={() => window.history.back()}
              >
                <ArrowLeft className="tv-btn-icon" />
                <span>Back</span>
              </TvAnimeDetailBtn>
            </div>

            <p className="tv-detail-section-label">Episodes</p>
            <div className="tv-server-row">
              {episodes.map((ep) => (
                <TvAnimeDetailBtn
                  key={ep}
                  id={`tv-anime-ep-${ep}`}
                  className="tv-player-btn"
                  onSelect={() => {
                    void navigate({
                      to: "/tv/anime-watch/$id",
                      params: { id },
                      search: { ep, audio: "sub" },
                    });
                  }}
                >
                  Ep {ep}
                </TvAnimeDetailBtn>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
