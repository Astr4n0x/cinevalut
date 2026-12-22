import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Bookmark, Check, Play, Server, Star } from "lucide-react";
import { getDetail, getTvSeasons } from "@/lib/tmdb.functions";
import { useWatchlist } from "@/lib/watchlist";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  isValidServerId,
  type MediaKind,
} from "@/lib/servers";
import { useTvFocusable } from "@/tv/focus";

export const Route = createFileRoute("/tv/title/$mediaType/$id")({
  component: TvTitleDetailPage,
});

function TvFocusableButton({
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

function TvTitleDetailPage() {
  const { mediaType, id } = Route.useParams();
  const navigate = useNavigate();
  const normalizedMediaType: MediaKind = mediaType === "tv" ? "tv" : "movie";
  const isTV = normalizedMediaType === "tv";

  const fetchDetail = useServerFn(getDetail);
  const fetchSeasons = useServerFn(getTvSeasons);

  const { data, isPending, isError } = useQuery({
    queryKey: ["tv-detail", normalizedMediaType, id],
    queryFn: () => fetchDetail({ data: { mediaType: normalizedMediaType, id: Number(id) } }),
  });

  const { data: seasons } = useQuery({
    queryKey: ["tv-seasons", id],
    queryFn: () => fetchSeasons({ data: { id: Number(id) } }),
    enabled: isTV,
  });

  const [selectedServer, setSelectedServer] = useState(DEFAULT_SERVER_ID);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const { isSignedIn, isInWatchlist, toggleWatchlist } = useWatchlist();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SERVER_STORAGE_KEY);
      if (saved && isValidServerId(saved)) {
        setSelectedServer(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleServerSelect = (serverId: string) => {
    setSelectedServer(serverId);
    try {
      window.localStorage.setItem(SERVER_STORAGE_KEY, serverId);
    } catch {
      // Ignore storage errors
    }
  };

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
        <h1 className="tv-detail-title">Title Unavailable</h1>
        <p className="tv-detail-overview">Could not load details for this title.</p>
        <TvFocusableButton
          id="tv-detail-back-err"
          className="tv-btn tv-btn-primary"
          autoFocus
          onSelect={() => window.history.back()}
        >
          <ArrowLeft className="tv-btn-icon" />
          <span>Go Back</span>
        </TvFocusableButton>
      </div>
    );
  }

  return (
    <div className="tv-detail-page">
      {data.backdrop && (
        <img src={data.backdrop} alt={data.title} className="tv-detail-backdrop" decoding="async" />
      )}
      <div className="tv-detail-overlay" />

      <div className="tv-detail-inner">
        <div className="tv-detail-top">
          {data.poster && (
            <img src={data.poster} alt={data.title} className="tv-detail-poster" decoding="async" />
          )}

          <div className="tv-detail-info">
            <div className="tv-detail-badges">
              <span className="tv-detail-badge is-gold">{isTV ? "TV Series" : "Movie"}</span>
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
              {data.runtime && <span className="tv-detail-badge">{data.runtime} min</span>}
              {data.seasons && <span className="tv-detail-badge">{data.seasons} Seasons</span>}
              {data.genres.slice(0, 4).map((g) => (
                <span key={g} className="tv-detail-badge">
                  {g}
                </span>
              ))}
            </div>

            <h1 className="tv-detail-title">{data.title}</h1>
            {data.overview && <p className="tv-detail-overview">{data.overview}</p>}

            <div className="tv-hero-actions">
              <TvFocusableButton
                id="tv-detail-watch"
                className="tv-btn tv-btn-primary"
                autoFocus
                onSelect={() => {
                  void navigate({
                    to: "/tv/watch/$mediaType/$id",
                    params: { mediaType: normalizedMediaType, id },
                    search: {
                      server: selectedServer,
                      season: isTV ? selectedSeason : undefined,
                      episode: isTV ? 1 : undefined,
                    },
                  });
                }}
              >
                <Play className="tv-btn-icon" style={{ fill: "#090b10" }} />
                <span>{isTV ? `Watch S${selectedSeason} E1` : "Watch Now"}</span>
              </TvFocusableButton>

              <TvFocusableButton
                id="tv-detail-watchlist"
                className={`tv-btn ${isInWatchlist(normalizedMediaType, data.id) ? "tv-btn-primary" : "tv-btn-secondary"}`}
                onSelect={() => {
                  if (!isSignedIn) {
                    void navigate({ to: "/tv/account" });
                    return;
                  }
                  void toggleWatchlist({
                    media_id: data.id,
                    media_type: normalizedMediaType,
                    title: data.title,
                    poster: data.poster,
                    backdrop: data.backdrop,
                    rating: data.rating,
                    year: data.year,
                  });
                }}
              >
                {isInWatchlist(normalizedMediaType, data.id) ? (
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
              </TvFocusableButton>

              <TvFocusableButton
                id="tv-detail-back"
                className="tv-btn tv-btn-secondary"
                onSelect={() => window.history.back()}
              >
                <ArrowLeft className="tv-btn-icon" />
                <span>Back</span>
              </TvFocusableButton>
            </div>

            <p className="tv-detail-section-label">
              <Server style={{ width: 14, height: 14, marginRight: 6, verticalAlign: "-2px" }} />
              Streaming Server
            </p>
            <div className="tv-server-row">
              {EMBED_SERVERS.map((srv) => (
                <TvFocusableButton
                  key={srv.id}
                  id={`tv-detail-srv-${srv.id}`}
                  className={`tv-player-btn ${selectedServer === srv.id ? "is-active" : ""}`}
                  onSelect={() => handleServerSelect(srv.id)}
                >
                  {srv.name}
                </TvFocusableButton>
              ))}
            </div>

            {isTV && seasons && seasons.length > 0 && (
              <>
                <p className="tv-detail-section-label">Season</p>
                <div className="tv-server-row">
                  {seasons.slice(0, 10).map((s) => (
                    <TvFocusableButton
                      key={s.number}
                      id={`tv-detail-season-${s.number}`}
                      className={`tv-player-btn ${selectedSeason === s.number ? "is-active" : ""}`}
                      onSelect={() => setSelectedSeason(s.number)}
                    >
                      Season {s.number}
                    </TvFocusableButton>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
