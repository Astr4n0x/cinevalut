import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Monitor,
  RotateCw,
  Server,
  ShieldCheck,
  ShieldOff,
  Star,
} from "lucide-react";
import { getAnimeDetail, getAnimeStream, type AnimeAudioType } from "@/lib/anime.functions";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { usePlayerFullscreen } from "@/hooks/use-player-fullscreen";
import { useWatchHistory } from "@/lib/watch-history";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/anime/watch/$id")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { ep?: number | undefined; audio?: AnimeAudioType | undefined; ani?: number | undefined } => {
    const epNum = Number(search["ep"]);
    const aniNum = Number(search["ani"]);
    return {
      ep: Number.isFinite(epNum) && epNum >= 1 ? Math.floor(epNum) : undefined,
      audio: search["audio"] === "dub" ? "dub" : search["audio"] === "sub" ? "sub" : undefined,
      ani: Number.isFinite(aniNum) && aniNum > 0 ? Math.floor(aniNum) : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Watch Anime — CineVault" },
      { name: "description", content: "Stream subbed and dubbed anime episodes on CineVault." },
    ],
  }),
  component: AnimePlayerPage,
});

function AnimePlayerPage() {
  const { id } = Route.useParams();
  const { ep: searchEp, audio: searchAudio, ani: searchAni } = Route.useSearch();
  const navigate = Route.useNavigate();
  const idNum = Number(id);

  const fetchDetail = useServerFn(getAnimeDetail);
  const fetchStream = useServerFn(getAnimeStream);

  const episode = searchEp ?? 1;
  const audio: AnimeAudioType = searchAudio ?? "sub";

  const { data: detail, isPending: detailPending } = useQuery({
    queryKey: ["anime-detail", id],
    queryFn: () => fetchDetail({ data: { id: idNum } }),
    enabled: Number.isFinite(idNum) && idNum > 0,
    staleTime: 10 * 60_000,
  });

  const resolvedAniId = detail?.aniId ?? searchAni ?? (Number.isFinite(idNum) ? idNum : null);
  const resolvedMalId = detail?.malId ?? null;

  const {
    data: streamData,
    isPending: streamPending,
    isError: streamError,
  } = useQuery({
    queryKey: ["anime-stream", resolvedAniId, resolvedMalId, episode, audio],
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

  const [selectedServerId, setSelectedServerId] = useState<string>("");
  const [reloadKey, setReloadKey] = useState(0);
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [isTheater, setIsTheater] = useState(false);
  const [blockRedirects, setBlockRedirects] = useState(true);
  const { recordWatch } = useWatchHistory();

  const {
    playerWrapperRef,
    isFullscreen,
    isRotatedPseudoFullscreen,
    isPseudoFullscreen,
    toggleFullscreen,
  } = usePlayerFullscreen();

  const servers = useMemo(() => streamData?.servers ?? [], [streamData]);
  const activeServer = useMemo(
    () => servers.find((s) => s.id === selectedServerId) ?? servers[0] ?? null,
    [servers, selectedServerId],
  );
  const embedUrl = activeServer?.embedUrl ?? "";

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

  const episodeCount = Math.max(
    episode,
    streamData?.totalEpisodes ?? 0,
    streamData?.episodes.length ?? 0,
    detail?.episodes ?? 0,
    detail?.episodeTitles.length ?? 0,
    1,
  );

  const episodeItems = useMemo(() => {
    const titleMap = new Map<number, string>();
    for (const ep of detail?.episodeTitles ?? []) {
      titleMap.set(ep.number, ep.title);
    }
    for (const ep of streamData?.episodes ?? []) {
      if (!titleMap.has(ep.number)) titleMap.set(ep.number, ep.title);
    }
    return Array.from({ length: episodeCount }, (_, i) => {
      const num = i + 1;
      return {
        number: num,
        title: titleMap.get(num) ?? `Episode ${num}`,
      };
    });
  }, [episodeCount, detail, streamData]);

  const setWatchParams = (nextEp: number, nextAudio: AnimeAudioType) => {
    void navigate({
      search: { ep: nextEp, audio: nextAudio, ani: searchAni },
      replace: true,
    });
  };

  return (
    <div className="mx-auto max-w-[1600px] overflow-x-clip px-4 py-3 sm:py-6 md:px-8 md:py-8">
      <div className="mb-3 flex items-center justify-between gap-4 sm:mb-4">
        <Link
          to="/anime/$id"
          params={{ id }}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to {detail?.title ?? "anime details"}
        </Link>
        <span className="rounded-md bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
          Episode {episode} · {audio.toUpperCase()}
        </span>
      </div>

      <div className={cn("flex flex-col gap-6 md:gap-8", !isTheater && "lg:flex-row")}>
        {/* Main Column (Player + Server Switcher + Details) */}
        <div className="min-w-0 w-full flex-1">
          {/* Video Frame Wrapper */}
          <div
            ref={playerWrapperRef}
            className={cn(
              "relative overflow-hidden bg-black shadow-lg [&:fullscreen]:fixed [&:fullscreen]:inset-0 [&:fullscreen]:mx-0 [&:fullscreen]:h-full [&:fullscreen]:w-full [&:fullscreen]:max-w-none [&:fullscreen]:rounded-none [&:fullscreen]:ring-0 [&:-webkit-full-screen]:fixed [&:-webkit-full-screen]:inset-0 [&:-webkit-full-screen]:mx-0 [&:-webkit-full-screen]:h-full [&:-webkit-full-screen]:w-full [&:-webkit-full-screen]:max-w-none [&:-webkit-full-screen]:rounded-none [&:-webkit-full-screen]:ring-0",
              isRotatedPseudoFullscreen
                ? "fixed top-1/2 left-1/2 z-[100] h-[100dvw] w-[100dvh] -translate-x-1/2 -translate-y-1/2 rotate-90 rounded-none ring-0"
                : isPseudoFullscreen
                  ? "fixed inset-0 z-[100] h-[100dvh] w-[100dvw] rounded-none ring-0"
                  : "-mx-4 aspect-video w-[calc(100%+2rem)] rounded-none ring-0 sm:mx-auto sm:w-full sm:max-w-[calc(85dvh*16/9)] sm:rounded-xl sm:ring-1 sm:ring-border",
            )}
          >
            {embedUrl ? (
              <iframe
                key={`${embedUrl}-${reloadKey}-${blockRedirects ? "safe" : "open"}`}
                src={embedUrl}
                className="h-full w-full border-0"
                sandbox={
                  blockRedirects
                    ? "allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock"
                    : undefined
                }
                allowFullScreen
                allow="autoplay *; fullscreen *; encrypted-media *; picture-in-picture *; accelerometer *; gyroscope *"
                title={`Watch ${detail?.title ?? "Anime"} Episode ${episode} (${activeServer?.name ?? "Yenime"})`}
                onLoad={() => setIsFrameLoading(false)}
              />
            ) : !streamPending && !detailPending ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
                <p className="text-sm font-medium text-foreground">
                  {streamError
                    ? "Failed to load anime stream from Yenime."
                    : `No ${audio.toUpperCase()} stream found for Episode ${episode}.`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Try switching between SUB and DUB, selecting another episode, or reloading.
                </p>
              </div>
            ) : null}

            {/* Non-blocking stream loading indicator */}
            {(detailPending || streamPending || isFrameLoading) && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 backdrop-blur-[2px] transition-opacity">
                <Loader2 className="size-8 animate-spin text-primary" />
                <span className="text-xs font-medium tracking-wide text-foreground/90">
                  {detailPending || streamPending
                    ? "Resolving Yenime stream..."
                    : `Loading ${activeServer?.name ?? "player"}...`}
                </span>
              </div>
            )}

            {/* Exit button shown only while wrapper fullscreen is active */}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Exit fullscreen"
                className="absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-lg bg-black/75 px-3 py-1.5 text-xs font-medium text-white opacity-75 ring-1 ring-white/20 backdrop-blur-sm transition-opacity hover:opacity-100 sm:right-4 sm:top-4 sm:opacity-50"
              >
                <Minimize2 className="size-3.5" />
                Exit Fullscreen
              </button>
            )}
          </div>

          {/* Player Controls & Server Selection */}
          <div className="glass-panel mt-4 rounded-2xl p-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Server className="size-4 text-primary" />
                <label htmlFor="anime-server-select" className="text-sm font-semibold">
                  Server
                </label>
                <div className="relative">
                  <select
                    id="anime-server-select"
                    aria-label="Select anime streaming server"
                    value={activeServer?.id ?? ""}
                    disabled={servers.length === 0}
                    onChange={(e) => {
                      setSelectedServerId(e.target.value);
                      setIsFrameLoading(true);
                    }}
                    className="appearance-none rounded-lg border border-white/10 bg-background/80 py-1.5 pl-3 pr-8 text-xs font-medium text-foreground transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none disabled:opacity-50"
                  >
                    {servers.length > 0 ? (
                      servers.map((server, idx) => (
                        <option key={server.id} value={server.id}>
                          Server {idx + 1}: {server.name}
                        </option>
                      ))
                    ) : (
                      <option value="">
                        {detailPending || streamPending ? "Loading..." : "Unavailable"}
                      </option>
                    )}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                </div>

                {/* SUB / DUB toggle */}
                <div
                  className="inline-flex items-center rounded-lg border border-white/10 bg-background/80 p-0.5"
                  role="radiogroup"
                  aria-label="Audio type"
                >
                  {(["sub", "dub"] as const).map((option) => {
                    const active = audio === option;
                    const disabled =
                      (option === "sub" && streamData?.hasSub === false) ||
                      (option === "dub" && streamData?.hasDub === false);
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={disabled}
                        onClick={() => setWatchParams(episode, option)}
                        className={cn(
                          "rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="mr-1 flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={episode <= 1}
                    onClick={() => setWatchParams(episode - 1, audio)}
                    title="Previous episode"
                  >
                    <ChevronLeft className="size-4" />
                    Prev
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={episode >= episodeCount}
                    onClick={() => setWatchParams(episode + 1, audio)}
                    title="Next episode"
                  >
                    Next
                    <ChevronRight className="size-4" />
                  </Button>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={blockRedirects ? "default" : "outline"}
                  onClick={() => setBlockRedirects((v) => !v)}
                  title={
                    blockRedirects
                      ? "Popup & redirect ad shield is ON. Click to disable if a server won't play."
                      : "Popup & redirect ad shield is OFF. Click to block popup/redirect ads."
                  }
                  className="gap-1.5"
                >
                  {blockRedirects ? (
                    <>
                      <ShieldCheck className="size-3.5" />
                      Ad Shield
                    </>
                  ) : (
                    <>
                      <ShieldOff className="size-3.5" />
                      Shield Off
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setReloadKey((k) => k + 1)}
                  title="Reload current server"
                  className="gap-1.5"
                >
                  <RotateCw className="size-3.5" />
                  Reload
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant={isTheater ? "default" : "outline"}
                  onClick={() => setIsTheater((v) => !v)}
                  title="Toggle theater mode"
                  className="hidden gap-1.5 lg:inline-flex"
                >
                  <Monitor className="size-3.5" />
                  Theater
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void toggleFullscreen()}
                  title="Toggle fullscreen (F)"
                  className="gap-1.5"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="size-3.5" />
                      Exit
                    </>
                  ) : (
                    <>
                      <Maximize2 className="size-3.5" />
                      Fullscreen
                    </>
                  )}
                </Button>
              </div>
            </div>

            {servers.length > 0 && (
              <div
                className="mt-3 flex flex-wrap gap-2"
                role="radiogroup"
                aria-label="Anime streaming servers"
              >
                {servers.map((server, idx) => {
                  const isSelected = server.id === activeServer?.id;
                  return (
                    <button
                      key={server.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setSelectedServerId(server.id);
                        setIsFrameLoading(true);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground shadow-sm"
                          : "border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <span
                        className={cn(
                          "inline-flex size-5 items-center justify-center rounded text-[11px] font-bold",
                          isSelected
                            ? "bg-primary-foreground/20 text-primary-foreground"
                            : "bg-secondary text-muted-foreground",
                        )}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-semibold">{server.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mt-2.5 text-xs text-muted-foreground">
              {activeServer
                ? `Playing ${audio.toUpperCase()} Episode ${episode} on ${activeServer.name} via Yenime.`
                : "Powered by Yenime streaming."}
            </p>
          </div>

          {/* Title Metadata */}
          <div className="mt-6">
            {detailPending ? (
              <div className="space-y-3">
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-bold md:text-3xl lg:text-4xl">{detail?.title}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1 font-medium text-primary">
                    <Star className="size-4 fill-primary" />
                    {detail?.rating?.toFixed(1)}
                  </span>
                  {detail?.year && <span>{detail.year}</span>}
                  {detail?.duration && <span>{detail.duration}</span>}
                  <span className="rounded bg-primary/20 px-2 py-0.5 font-medium text-primary">
                    Ep {episode} · {audio.toUpperCase()}
                  </span>
                </div>

                <div className="mt-5 flex gap-3">
                  <Button asChild variant="secondary" className="gap-2">
                    <Link to="/anime/$id" params={{ id }}>
                      <Info className="size-4" />
                      More Info
                    </Link>
                  </Button>
                </div>

                <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
                  {detail?.overview}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Episodes Sidebar */}
        <div className={cn("w-full shrink-0", !isTheater && "lg:w-[350px] xl:w-[400px]")}>
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-5 text-xl font-semibold">Episodes</h2>

            <div className="space-y-5">
              <div className="flex flex-col gap-2">
                <label
                  className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  htmlFor="anime-episode-select"
                >
                  Episode
                </label>
                <div className="relative">
                  <select
                    id="anime-episode-select"
                    className="w-full appearance-none rounded-lg border border-input bg-background px-4 py-2.5 pr-9 text-sm font-medium transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    value={episode}
                    onChange={(e) => setWatchParams(Number(e.target.value), audio)}
                  >
                    {episodeItems.map((ep) => (
                      <option key={ep.number} value={ep.number}>
                        {ep.number}. {ep.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Quick Pick
                </span>
                <div className="grid max-h-80 grid-cols-5 gap-2 overflow-y-auto pr-1">
                  {episodeItems.map((ep) => {
                    const active = ep.number === episode;
                    return (
                      <button
                        key={ep.number}
                        type="button"
                        title={ep.title}
                        onClick={() => setWatchParams(ep.number, audio)}
                        className={cn(
                          "rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                        )}
                      >
                        {ep.number}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
