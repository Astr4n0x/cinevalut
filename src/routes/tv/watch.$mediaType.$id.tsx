import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  RotateCw,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { getDetail, getTvSeasons } from "@/lib/tmdb.functions";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  getEmbedServer,
  isValidServerId,
  withAutoplayParam,
  type MediaKind,
} from "@/lib/servers";
import { useTvFocusable } from "@/tv/focus";
import { useTvPlayerRemote } from "@/tv/useTvPlayerRemote";
import { useWatchHistory } from "@/lib/watch-history";

export const Route = createFileRoute("/tv/watch/$mediaType/$id")({
  validateSearch: (
    search: Record<string, unknown>,
  ): {
    server?: string | undefined;
    season?: number | undefined;
    episode?: number | undefined;
  } => {
    const s = Number(search["season"]);
    const e = Number(search["episode"]);
    return {
      server:
        typeof search["server"] === "string" && isValidServerId(search["server"])
          ? search["server"]
          : undefined,
      season: Number.isFinite(s) && s >= 1 ? Math.floor(s) : undefined,
      episode: Number.isFinite(e) && e >= 1 ? Math.floor(e) : undefined,
    };
  },
  component: TvPlayerPage,
});

function TvHudButton({
  id,
  className,
  autoFocus,
  disabled,
  onSelect,
  children,
}: {
  id: string;
  className: string;
  autoFocus?: boolean | undefined;
  disabled?: boolean | undefined;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id,
    group: "player-hud",
    autoFocus,
    disabled,
    onSelect,
  });

  return (
    <button ref={ref} type="button" className={className} disabled={disabled} {...focusProps}>
      {children}
    </button>
  );
}

function TvPlayerPage() {
  const { mediaType, id } = Route.useParams();
  const { server: searchServer, season: searchSeason, episode: searchEpisode } = Route.useSearch();
  const normalizedMediaType: MediaKind = mediaType === "tv" ? "tv" : "movie";
  const isTV = normalizedMediaType === "tv";

  const fetchDetail = useServerFn(getDetail);
  const fetchSeasons = useServerFn(getTvSeasons);

  const { data: detail } = useQuery({
    queryKey: ["tv-detail", normalizedMediaType, id],
    queryFn: () => fetchDetail({ data: { mediaType: normalizedMediaType, id: Number(id) } }),
  });

  const { data: seasons } = useQuery({
    queryKey: ["tv-seasons", id],
    queryFn: () => fetchSeasons({ data: { id: Number(id) } }),
    enabled: isTV,
  });

  const [serverId, setServerId] = useState(searchServer ?? DEFAULT_SERVER_ID);
  const [season, setSeason] = useState(searchSeason ?? 1);
  const [episode, setEpisode] = useState(searchEpisode ?? 1);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [blockRedirects, setBlockRedirects] = useState(true);
  const { iframeRef, hudVisible, setHudVisible, feedback, seekBy } = useTvPlayerRemote();
  const { recordWatch } = useWatchHistory();

  useEffect(() => {
    if (searchServer && isValidServerId(searchServer)) {
      setServerId(searchServer);
      return;
    }
    try {
      const saved = window.localStorage.getItem(SERVER_STORAGE_KEY);
      if (saved && isValidServerId(saved)) {
        setServerId(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, [searchServer]);

  const handleSelectServer = useCallback((nextId: string) => {
    setServerId(nextId);
    setIsFrameLoading(true);
    try {
      window.localStorage.setItem(SERVER_STORAGE_KEY, nextId);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const currentSeason = useMemo(() => seasons?.find((s) => s.number === season), [seasons, season]);
  const episodeCount = currentSeason?.episodeCount ?? 1;

  const activeServer = useMemo(() => getEmbedServer(serverId), [serverId]);
  const embedUrl = useMemo(
    () =>
      withAutoplayParam(
        activeServer.buildUrl({
          mediaType: normalizedMediaType,
          id,
          season,
          episode,
        }),
      ),
    [activeServer, normalizedMediaType, id, season, episode],
  );

  useEffect(() => {
    setIsFrameLoading(true);
    const timer = window.setTimeout(() => setIsFrameLoading(false), 4500);
    return () => window.clearTimeout(timer);
  }, [embedUrl, reloadKey]);

  useEffect(() => {
    if (!detail) return;
    void recordWatch({
      media_id: detail.id,
      media_type: normalizedMediaType,
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.backdrop,
      rating: detail.rating,
      year: detail.year,
      season: isTV ? season : null,
      episode: isTV ? episode : null,
      audio: null,
    });
  }, [detail, episode, isTV, normalizedMediaType, recordWatch, season]);

  const canGoPrev = isTV && episode > 1;
  const canGoNext = isTV && episode < episodeCount;

  return (
    <div className="tv-player-screen">
      <iframe
        ref={iframeRef}
        key={`${embedUrl}-${reloadKey}-${blockRedirects ? "safe" : "open"}`}
        src={embedUrl}
        className="tv-player-iframe"
        sandbox={
          blockRedirects
            ? "allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
            : undefined
        }
        allowFullScreen
        allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *; accelerometer *; gyroscope *"
        title={`Watch ${detail?.title ?? "title"} (${activeServer.name})`}
        onLoad={() => setIsFrameLoading(false)}
      />

      {isFrameLoading && (
        <div className="tv-player-loading">
          <Loader2 className="animate-spin" style={{ width: 42, height: 42, color: "#eab308" }} />
          <p style={{ marginTop: 14, fontSize: 18, fontWeight: 600 }}>
            Loading {activeServer.name}...
          </p>
        </div>
      )}

      {feedback && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 80,
            padding: "14px 28px",
            borderRadius: 12,
            backgroundColor: "rgba(9, 11, 16, 0.88)",
            border: "2px solid #eab308",
            color: "#ffffff",
            fontSize: 22,
            fontWeight: 700,
            pointerEvents: "none",
          }}
        >
          {feedback}
        </div>
      )}

      <div className={`tv-player-hud-top ${hudVisible ? "" : "tv-player-hud-hidden"}`}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <TvHudButton
            id="tv-player-back"
            className="tv-player-btn"
            autoFocus
            onSelect={() => window.history.back()}
          >
            <ArrowLeft style={{ width: 18, height: 18, marginRight: 8 }} />
            Back
          </TvHudButton>
          <div style={{ marginLeft: 14 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#ffffff" }}>
              {detail?.title ?? "Now Playing"}
            </div>
            {isTV && (
              <div style={{ fontSize: 14, color: "#fde047", fontWeight: 600 }}>
                Season {season} · Episode {episode}
              </div>
            )}
          </div>
        </div>

        <TvHudButton
          id="tv-player-toggle-hud"
          className="tv-player-btn"
          onSelect={() => setHudVisible((v) => !v)}
        >
          {hudVisible ? (
            <>
              <EyeOff style={{ width: 18, height: 18, marginRight: 8 }} />
              Hide Controls
            </>
          ) : (
            <>
              <Eye style={{ width: 18, height: 18, marginRight: 8 }} />
              Show Controls
            </>
          )}
        </TvHudButton>
      </div>

      <div className={`tv-player-hud-bottom ${hudVisible ? "" : "tv-player-hud-hidden"}`}>
        <div className="tv-player-controls-row">
          {isTV && (
            <>
              <TvHudButton
                id="tv-player-prev-ep"
                className="tv-player-btn"
                disabled={!canGoPrev}
                onSelect={() => setEpisode((e) => Math.max(1, e - 1))}
              >
                <ChevronLeft style={{ width: 18, height: 18, marginRight: 4 }} />
                Prev Ep
              </TvHudButton>
              <TvHudButton
                id="tv-player-next-ep"
                className="tv-player-btn"
                disabled={!canGoNext}
                onSelect={() => setEpisode((e) => Math.min(episodeCount, e + 1))}
              >
                Next Ep
                <ChevronRight style={{ width: 18, height: 18, marginLeft: 4 }} />
              </TvHudButton>
              {seasons && seasons.length > 1 && (
                <TvHudButton
                  id="tv-player-next-season"
                  className="tv-player-btn"
                  onSelect={() => {
                    const nextS = season < seasons.length ? season + 1 : 1;
                    setSeason(nextS);
                    setEpisode(1);
                  }}
                >
                  Season {season}/{seasons.length}
                </TvHudButton>
              )}
            </>
          )}

          <TvHudButton id="tv-player-rewind" className="tv-player-btn" onSelect={() => seekBy(-10)}>
            <ChevronLeft style={{ width: 16, height: 16, marginRight: 4 }} />
            -10s
          </TvHudButton>

          <TvHudButton id="tv-player-forward" className="tv-player-btn" onSelect={() => seekBy(10)}>
            +10s
            <ChevronRight style={{ width: 16, height: 16, marginLeft: 4 }} />
          </TvHudButton>

          <TvHudButton
            id="tv-player-reload"
            className="tv-player-btn"
            onSelect={() => setReloadKey((k) => k + 1)}
          >
            <RotateCw style={{ width: 16, height: 16, marginRight: 8 }} />
            Reload
          </TvHudButton>

          <TvHudButton
            id="tv-player-safemode"
            className={`tv-player-btn ${blockRedirects ? "is-active" : ""}`}
            onSelect={() => setBlockRedirects((v) => !v)}
          >
            {blockRedirects ? (
              <ShieldCheck style={{ width: 16, height: 16, marginRight: 8 }} />
            ) : (
              <ShieldOff style={{ width: 16, height: 16, marginRight: 8 }} />
            )}
            {blockRedirects ? "Safe Mode: On" : "Safe Mode: Off"}
          </TvHudButton>
        </div>

        <div className="tv-player-controls-row">
          {EMBED_SERVERS.map((srv) => (
            <TvHudButton
              key={srv.id}
              id={`tv-player-srv-${srv.id}`}
              className={`tv-player-btn ${activeServer.id === srv.id ? "is-active" : ""}`}
              onSelect={() => handleSelectServer(srv.id)}
            >
              {srv.name}
            </TvHudButton>
          ))}
        </div>
      </div>
    </div>
  );
}
