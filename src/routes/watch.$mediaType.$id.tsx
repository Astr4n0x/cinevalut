import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  User,
} from "lucide-react";
import { getDetail, getTvSeasons } from "@/lib/tmdb.functions";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  getEmbedServer,
  isValidServerId,
  type MediaKind,
} from "@/lib/servers";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenElement = HTMLDivElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "portrait" | "any" | "natural") => Promise<void>;
  unlock?: () => void;
};

function isMobileOrTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 1024;
}

async function lockLandscapeOrientation(): Promise<boolean> {
  try {
    const orientation = window.screen?.orientation as LockableOrientation | undefined;
    if (orientation?.lock) {
      await orientation.lock("landscape");
      return true;
    }
  } catch {
    // Orientation lock is unsupported or blocked on desktop, iOS Safari, or some WebViews.
  }
  return false;
}

function unlockOrientation(): void {
  try {
    const orientation = window.screen?.orientation as LockableOrientation | undefined;
    orientation?.unlock?.();
  } catch {
    // Ignore orientation unlock errors.
  }
}

export const Route = createFileRoute("/watch/$mediaType/$id")({
  validateSearch: (search: Record<string, unknown>): { server?: string | undefined } => ({
    server:
      typeof search["server"] === "string" && isValidServerId(search["server"])
        ? search["server"]
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Watch — CineVault" },
      { name: "description", content: "Stream this title for free via CineVault." },
    ],
  }),
  component: PlayerPage,
});

function getFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function PlayerPage() {
  const { mediaType, id } = Route.useParams();
  const { server: searchServer } = Route.useSearch();
  const navigate = Route.useNavigate();
  const normalizedMediaType: MediaKind = mediaType === "tv" ? "tv" : "movie";
  const isTV = normalizedMediaType === "tv";

  const fetchDetail = useServerFn(getDetail);
  const fetchSeasons = useServerFn(getTvSeasons);

  const { data: detail, isPending: detailPending } = useQuery({
    queryKey: ["detail", mediaType, id],
    queryFn: () => fetchDetail({ data: { mediaType: normalizedMediaType, id: Number(id) } }),
  });

  const { data: seasons } = useQuery({
    queryKey: ["seasons", id],
    queryFn: () => fetchSeasons({ data: { id: Number(id) } }),
    enabled: isTV,
  });

  const [serverId, setServerId] = useState<string>(searchServer ?? DEFAULT_SERVER_ID);
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [isTheater, setIsTheater] = useState(false);
  const [blockRedirects, setBlockRedirects] = useState(true);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const playerWrapperRef = useRef<HTMLDivElement>(null);
  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;
  const isRotatedPseudoFullscreen = isPseudoFullscreen && isPortraitMobile;

  // Sync from URL search param or hydrate preferred server from localStorage after mount.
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
      // Ignore storage access errors in restricted contexts.
    }
  }, [searchServer]);

  const handleSelectServer = useCallback(
    (nextId: string) => {
      setServerId(nextId);
      setIsFrameLoading(true);
      try {
        window.localStorage.setItem(SERVER_STORAGE_KEY, nextId);
      } catch {
        // Ignore storage access errors.
      }
      void navigate({
        search: { server: nextId },
        replace: true,
      });
    },
    [navigate],
  );

  const currentSeason = useMemo(() => seasons?.find((s) => s.number === season), [seasons, season]);

  const episodeCount = currentSeason?.episodeCount ?? 1;
  const episodes = useMemo(
    () => Array.from({ length: episodeCount }, (_, i) => i + 1),
    [episodeCount],
  );

  const activeServer = useMemo(() => getEmbedServer(serverId), [serverId]);
  const embedUrl = useMemo(
    () =>
      activeServer.buildUrl({
        mediaType: normalizedMediaType,
        id,
        season,
        episode,
      }),
    [activeServer, normalizedMediaType, id, season, episode],
  );

  // Trigger loading indicator on stream change with a safety timeout so it never sticks.
  useEffect(() => {
    setIsFrameLoading(true);
    const timer = window.setTimeout(() => setIsFrameLoading(false), 4500);
    return () => window.clearTimeout(timer);
  }, [embedUrl, reloadKey]);

  // Track whether mobile viewport is portrait so pseudo-fullscreen can rotate to landscape.
  useEffect(() => {
    const updateOrientationState = () => {
      setIsPortraitMobile(isMobileOrTouchDevice() && window.innerHeight > window.innerWidth);
    };
    updateOrientationState();
    window.addEventListener("resize", updateOrientationState);
    window.addEventListener("orientationchange", updateOrientationState);
    return () => {
      window.removeEventListener("resize", updateOrientationState);
      window.removeEventListener("orientationchange", updateOrientationState);
    };
  }, []);

  // Prevent background page scroll while pseudo-fullscreen overlay is active.
  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isPseudoFullscreen]);

  // Release any orientation lock if the user navigates away while fullscreen is active.
  useEffect(() => {
    return () => {
      unlockOrientation();
    };
  }, []);

  // Sync native browser fullscreen state (including Escape exits and iframe fullscreen triggers).
  useEffect(() => {
    const onFullscreenChange = () => {
      const fsElement = getFullscreenElement();
      const active = Boolean(fsElement);
      setIsNativeFullscreen(active);
      if (active) {
        setIsPseudoFullscreen(false);
        if (fsElement !== playerWrapperRef.current && isMobileOrTouchDevice()) {
          void lockLandscapeOrientation();
        }
      } else {
        unlockOrientation();
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as FullscreenDocument;
    if (getFullscreenElement()) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
      unlockOrientation();
      return;
    }

    if (isPseudoFullscreen) {
      setIsPseudoFullscreen(false);
      unlockOrientation();
      return;
    }

    const wrapper = playerWrapperRef.current as FullscreenElement | null;
    if (!wrapper) return;

    const mobile = isMobileOrTouchDevice();

    try {
      if (wrapper.requestFullscreen) {
        await wrapper.requestFullscreen();
      } else if (wrapper.webkitRequestFullscreen) {
        await wrapper.webkitRequestFullscreen();
      } else {
        setIsPseudoFullscreen(true);
        if (mobile) void lockLandscapeOrientation();
        return;
      }

      if (mobile) {
        const locked = await lockLandscapeOrientation();
        // If native orientation lock is unsupported while still portrait on mobile,
        // switch to CSS-rotated landscape pseudo-fullscreen so the video fills landscape.
        if (!locked && window.innerHeight > window.innerWidth) {
          try {
            if (doc.exitFullscreen) await doc.exitFullscreen();
            else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
          } catch {
            // Ignore exit failure.
          }
          setIsNativeFullscreen(false);
          setIsPseudoFullscreen(true);
        }
      }
      return;
    } catch {
      // Fall back to CSS viewport fullscreen when native Fullscreen API is blocked.
    }

    setIsPseudoFullscreen(true);
    if (mobile) void lockLandscapeOrientation();
  }, [isPseudoFullscreen]);

  // Keyboard shortcuts: Escape exits fallback fullscreen; F toggles fullscreen.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isFormField) return;

      if (e.key === "Escape" && isPseudoFullscreen) {
        setIsPseudoFullscreen(false);
      } else if ((e.key === "f" || e.key === "F") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        void toggleFullscreen();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPseudoFullscreen, toggleFullscreen]);

  const canGoPrevEpisode = useMemo(() => {
    if (!isTV) return false;
    if (episode > 1) return true;
    const idx = seasons?.findIndex((s) => s.number === season) ?? -1;
    return idx > 0;
  }, [isTV, episode, seasons, season]);

  const canGoNextEpisode = useMemo(() => {
    if (!isTV) return false;
    if (episode < episodeCount) return true;
    const idx = seasons?.findIndex((s) => s.number === season) ?? -1;
    return Boolean(seasons && idx >= 0 && idx < seasons.length - 1);
  }, [isTV, episode, episodeCount, seasons, season]);

  const goPrevEpisode = () => {
    if (episode > 1) {
      setEpisode((ep) => ep - 1);
      return;
    }
    if (!seasons) return;
    const idx = seasons.findIndex((s) => s.number === season);
    if (idx > 0) {
      const prevSeason = seasons[idx - 1];
      if (prevSeason) {
        setSeason(prevSeason.number);
        setEpisode(Math.max(1, prevSeason.episodeCount));
      }
    }
  };

  const goNextEpisode = () => {
    if (episode < episodeCount) {
      setEpisode((ep) => ep + 1);
      return;
    }
    if (!seasons) return;
    const idx = seasons.findIndex((s) => s.number === season);
    if (idx >= 0 && idx < seasons.length - 1) {
      const nextSeason = seasons[idx + 1];
      if (nextSeason) {
        setSeason(nextSeason.number);
        setEpisode(1);
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] overflow-x-clip px-4 py-3 sm:py-6 md:px-8 md:py-8">
      <div className="mb-3 flex items-center justify-between gap-4 sm:mb-4">
        <Link
          to="/title/$mediaType/$id"
          params={{ mediaType, id }}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to {detail?.title ?? "details"}
        </Link>
        {isTV && (
          <span className="rounded-md bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
            Season {season} · Episode {episode}
          </span>
        )}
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
              title={`Watch ${detail?.title ?? "title"} (${activeServer.name})`}
              onLoad={() => setIsFrameLoading(false)}
            />

            {/* Non-blocking stream loading indicator */}
            {isFrameLoading && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 backdrop-blur-[2px] transition-opacity">
                <Loader2 className="size-8 animate-spin text-primary" />
                <span className="text-xs font-medium tracking-wide text-foreground/90">
                  Loading {activeServer.name}...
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
                <label htmlFor="server-select" className="text-sm font-semibold">
                  Server
                </label>
                <div className="relative">
                  <select
                    id="server-select"
                    aria-label="Select streaming server"
                    value={activeServer.id}
                    onChange={(e) => handleSelectServer(e.target.value)}
                    className="appearance-none rounded-lg border border-white/10 bg-background/80 py-1.5 pl-3 pr-8 text-xs font-medium text-foreground transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    {EMBED_SERVERS.map((server, idx) => (
                      <option key={server.id} value={server.id}>
                        Server {idx + 1}: {server.name} ({server.host})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isTV && (
                  <div className="mr-1 flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!canGoPrevEpisode}
                      onClick={goPrevEpisode}
                      title="Previous episode"
                    >
                      <ChevronLeft className="size-4" />
                      Prev
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!canGoNextEpisode}
                      onClick={goNextEpisode}
                      title="Next episode"
                    >
                      Next
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                )}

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

            <div
              className="mt-3 flex flex-wrap gap-2"
              role="radiogroup"
              aria-label="Streaming servers"
            >
              {EMBED_SERVERS.map((server, idx) => {
                const isSelected = server.id === activeServer.id;
                return (
                  <button
                    key={server.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectServer(server.id)}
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

            <p className="mt-2.5 text-xs text-muted-foreground">
              Playing on <span className="font-medium text-foreground">{activeServer.name}</span> —{" "}
              {activeServer.description}.{" "}
              {blockRedirects
                ? "Ad Shield is blocking popup & redirect ads (turn it off if a server refuses to load)."
                : "Ad Shield is off — switch it on to block popup/redirect ads."}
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
                  <span>{detail?.year}</span>
                  {detail?.runtime ? <span>{detail.runtime} min</span> : null}
                  {isTV && (
                    <span className="rounded bg-primary/20 px-2 py-0.5 font-medium text-primary">
                      S{season} E{episode}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex gap-3">
                  <Button asChild variant="secondary" className="gap-2">
                    <Link to="/title/$mediaType/$id" params={{ mediaType, id }}>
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

        {/* Sidebar (Episodes for TV / Cast for Movie) */}
        <div className={cn("w-full shrink-0", !isTheater && "lg:w-[350px] xl:w-[400px]")}>
          {isTV ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-5 text-xl font-semibold">Episodes</h2>

              <div className="space-y-5">
                <div className="flex flex-col gap-2">
                  <label
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    htmlFor="season-select"
                  >
                    Season
                  </label>
                  <div className="relative">
                    <select
                      id="season-select"
                      className="w-full appearance-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      value={season}
                      onChange={(e) => {
                        setSeason(Number(e.target.value));
                        setEpisode(1);
                      }}
                    >
                      {seasons?.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.name || `Season ${s.number}`}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    htmlFor="episode-select"
                  >
                    Episode
                  </label>
                  <div className="relative">
                    <select
                      id="episode-select"
                      className="w-full appearance-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      value={episode}
                      onChange={(e) => setEpisode(Number(e.target.value))}
                    >
                      {episodes.map((ep) => (
                        <option key={ep} value={ep}>
                          Episode {ep}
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
                  <div className="grid max-h-64 grid-cols-5 gap-2 overflow-y-auto pr-1">
                    {episodes.map((ep) => {
                      const active = ep === episode;
                      return (
                        <button
                          key={ep}
                          type="button"
                          onClick={() => setEpisode(ep)}
                          className={cn(
                            "rounded-lg border py-2 text-xs font-semibold transition-colors cursor-pointer",
                            active
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                          )}
                        >
                          {ep}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-4 text-xl font-semibold">Top Cast</h2>
              {detailPending ? (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {detail?.cast?.slice(0, 6).map((c) => (
                    <div key={c.id} className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted ring-1 ring-white/10">
                        {c.photo ? (
                          <img src={c.photo} alt={c.name} className="h-full w-full object-cover" />
                        ) : (
                          <User className="size-5 text-muted-foreground opacity-50" />
                        )}
                      </div>
                      <div className="flex flex-col overflow-hidden">
                        <span className="truncate text-sm font-semibold">{c.name}</span>
                        <span className="truncate text-xs text-muted-foreground">
                          {c.character}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
