import { useEffect, useMemo, useState } from "react";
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
import { getAnimeDetail, getAnimeStream, type AnimeAudioType } from "@/lib/anime.functions";
import { withAutoplayParam } from "@/lib/servers";
import { useTvFocusable } from "@/tv/focus";
import { useTvPlayerRemote } from "@/tv/useTvPlayerRemote";
import { useWatchHistory } from "@/lib/watch-history";

export const Route = createFileRoute("/tv/anime-watch/$id")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { ep?: number | undefined; audio?: AnimeAudioType | undefined } => {
    const epNum = Number(search["ep"]);
    return {
      ep: Number.isFinite(epNum) && epNum >= 1 ? Math.floor(epNum) : undefined,
      audio: search["audio"] === "dub" ? "dub" : "sub",
    };
  },
  component: TvAnimePlayerPage,
});

function TvAnimeHudBtn({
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

function TvAnimePlayerPage() {
  const { id } = Route.useParams();
  const { ep: searchEp, audio: searchAudio } = Route.useSearch();
  const idNum = Number(id);

  const [episode, setEpisode] = useState(searchEp ?? 1);
  const [audio, setAudio] = useState<AnimeAudioType>(searchAudio ?? "sub");
  const [selectedServerId, setSelectedServerId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [blockRedirects, setBlockRedirects] = useState(true);
  const { iframeRef, hudVisible, setHudVisible, feedback, seekBy } = useTvPlayerRemote();
  const { recordWatch } = useWatchHistory();

  const fetchDetail = useServerFn(getAnimeDetail);
  const fetchStream = useServerFn(getAnimeStream);

  const { data: detail, isPending: detailPending } = useQuery({
    queryKey: ["tv-anime-detail", id],
    queryFn: () => fetchDetail({ data: { id: idNum } }),
    enabled: Number.isFinite(idNum) && idNum > 0,
    staleTime: 10 * 60_000,
  });

  const resolvedAniId = detail?.aniId ?? (Number.isFinite(idNum) ? idNum : null);
  const resolvedMalId = detail?.malId ?? null;

  const { data: streamData, isPending: streamPending } = useQuery({
    queryKey: ["tv-anime-stream", resolvedAniId, resolvedMalId, episode, audio],
    queryFn: () =>
      fetchStream({
        data: {
          aniId: resolvedAniId,
          malId: resolvedMalId,
          episode,
          audio,
        },
      }),
    enabled: Boolean(resolvedAniId || resolvedMalId) && !detailPending,
    staleTime: 2 * 60_000,
  });

  const servers = useMemo(() => streamData?.servers ?? [], [streamData]);
  const activeServer = useMemo(
    () => servers.find((s) => s.id === selectedServerId) ?? servers[0] ?? null,
    [servers, selectedServerId],
  );
  const embedUrl = activeServer?.embedUrl ? withAutoplayParam(activeServer.embedUrl) : "";

  useEffect(() => {
    if (!embedUrl) {
      setIsFrameLoading(false);
      return;
    }
    setIsFrameLoading(true);
    const timer = window.setTimeout(() => setIsFrameLoading(false), 4500);
    return () => window.clearTimeout(timer);
  }, [embedUrl, reloadKey]);

  useEffect(() => {
    if (!detail) return;
    void recordWatch({
      media_id: detail.id,
      media_type: "anime",
      title: detail.title,
      poster: detail.poster,
      backdrop: detail.backdrop,
      rating: detail.rating,
      year: detail.year,
      season: null,
      episode,
      audio,
    });
  }, [audio, detail, episode, recordWatch]);

  const maxEp = Math.max(episode, streamData?.totalEpisodes ?? 0, detail?.episodes ?? 0, 1);

  return (
    <div className="tv-player-screen">
      {embedUrl ? (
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
          title={`Watch ${detail?.title ?? "Anime"} Ep ${episode}`}
          onLoad={() => setIsFrameLoading(false)}
        />
      ) : (
        <div className="tv-player-loading">
          {streamPending || detailPending ? (
            <>
              <Loader2
                className="animate-spin"
                style={{ width: 42, height: 42, color: "#eab308" }}
              />
              <p style={{ marginTop: 14, fontSize: 18, fontWeight: 600 }}>
                Finding anime stream...
              </p>
            </>
          ) : (
            <p style={{ fontSize: 20, color: "#cbd5e1" }}>
              No stream available for Episode {episode} ({audio.toUpperCase()}). Try switching
              Sub/Dub.
            </p>
          )}
        </div>
      )}

      {isFrameLoading && embedUrl && (
        <div className="tv-player-loading">
          <Loader2 className="animate-spin" style={{ width: 42, height: 42, color: "#eab308" }} />
          <p style={{ marginTop: 14, fontSize: 18, fontWeight: 600 }}>
            Loading {activeServer?.name ?? "stream"}...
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
          <TvAnimeHudBtn
            id="tv-anime-player-back"
            className="tv-player-btn"
            autoFocus
            onSelect={() => window.history.back()}
          >
            <ArrowLeft style={{ width: 18, height: 18, marginRight: 8 }} />
            Back
          </TvAnimeHudBtn>
          <div style={{ marginLeft: 14 }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#ffffff" }}>
              {detail?.title ?? "Anime Player"}
            </div>
            <div style={{ fontSize: 14, color: "#fde047", fontWeight: 600 }}>
              Episode {episode} · {audio.toUpperCase()}
            </div>
          </div>
        </div>

        <TvAnimeHudBtn
          id="tv-anime-player-toggle-hud"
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
        </TvAnimeHudBtn>
      </div>

      <div className={`tv-player-hud-bottom ${hudVisible ? "" : "tv-player-hud-hidden"}`}>
        <div className="tv-player-controls-row">
          <TvAnimeHudBtn
            id="tv-anime-prev-ep"
            className="tv-player-btn"
            disabled={episode <= 1}
            onSelect={() => setEpisode((e) => Math.max(1, e - 1))}
          >
            <ChevronLeft style={{ width: 18, height: 18, marginRight: 4 }} />
            Prev Ep
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-next-ep"
            className="tv-player-btn"
            disabled={episode >= maxEp}
            onSelect={() => setEpisode((e) => Math.min(maxEp, e + 1))}
          >
            Next Ep
            <ChevronRight style={{ width: 18, height: 18, marginLeft: 4 }} />
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-sub"
            className={`tv-player-btn ${audio === "sub" ? "is-active" : ""}`}
            onSelect={() => setAudio("sub")}
          >
            SUB
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-dub"
            className={`tv-player-btn ${audio === "dub" ? "is-active" : ""}`}
            onSelect={() => setAudio("dub")}
          >
            DUB
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-rewind"
            className="tv-player-btn"
            onSelect={() => seekBy(-10)}
          >
            <ChevronLeft style={{ width: 16, height: 16, marginRight: 4 }} />
            -10s
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-forward"
            className="tv-player-btn"
            onSelect={() => seekBy(10)}
          >
            +10s
            <ChevronRight style={{ width: 16, height: 16, marginLeft: 4 }} />
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-reload"
            className="tv-player-btn"
            onSelect={() => setReloadKey((k) => k + 1)}
          >
            <RotateCw style={{ width: 16, height: 16, marginRight: 8 }} />
            Reload
          </TvAnimeHudBtn>

          <TvAnimeHudBtn
            id="tv-anime-safemode"
            className={`tv-player-btn ${blockRedirects ? "is-active" : ""}`}
            onSelect={() => setBlockRedirects((v) => !v)}
          >
            {blockRedirects ? (
              <ShieldCheck style={{ width: 16, height: 16, marginRight: 8 }} />
            ) : (
              <ShieldOff style={{ width: 16, height: 16, marginRight: 8 }} />
            )}
            {blockRedirects ? "Safe Mode: On" : "Safe Mode: Off"}
          </TvAnimeHudBtn>
        </div>

        {servers.length > 0 && (
          <div className="tv-player-controls-row">
            {servers.map((srv) => (
              <TvAnimeHudBtn
                key={srv.id}
                id={`tv-anime-srv-${srv.id}`}
                className={`tv-player-btn ${activeServer?.id === srv.id ? "is-active" : ""}`}
                onSelect={() => setSelectedServerId(srv.id)}
              >
                {srv.name}
              </TvAnimeHudBtn>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
