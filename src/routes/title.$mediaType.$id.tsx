import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  Clock,
  Download,
  Film,
  Play,
  Server,
  Star,
  Tv,
  User,
  Youtube,
} from "lucide-react";
import { getDetail } from "@/lib/tmdb.functions";
import { useWatchlist } from "@/lib/watchlist";
import {
  DEFAULT_SERVER_ID,
  EMBED_SERVERS,
  SERVER_STORAGE_KEY,
  buildDownloadUrl,
  isValidServerId,
} from "@/lib/servers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/title/$mediaType/$id")({
  head: () => ({
    meta: [
      { title: "Title Details - CineVault" },
      {
        name: "description",
        content: "Cast, rating, genres, runtime and synopsis for this movie or series.",
      },
      { property: "og:title", content: "Title Details - CineVault" },
      { property: "og:description", content: "Cast, rating, genres, runtime and synopsis." },
    ],
  }),
  component: DetailPage,
});

function DetailPage() {
  const { mediaType, id } = Route.useParams();
  const navigate = useNavigate();
  const fetchDetail = useServerFn(getDetail);
  const { isSignedIn, isInWatchlist, toggleWatchlist } = useWatchlist();
  const { data, isPending, isError } = useQuery({
    queryKey: ["detail", mediaType, id],
    queryFn: () =>
      fetchDetail({ data: { mediaType: mediaType === "tv" ? "tv" : "movie", id: Number(id) } }),
  });

  const [showProviders, setShowProviders] = useState(false);
  const [selectedServer, setSelectedServer] = useState(DEFAULT_SERVER_ID);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SERVER_STORAGE_KEY);
      if (saved && isValidServerId(saved)) {
        setSelectedServer(saved);
      }
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  const handleServerChange = (nextId: string) => {
    setSelectedServer(nextId);
    try {
      window.localStorage.setItem(SERVER_STORAGE_KEY, nextId);
    } catch {
      // Ignore storage access errors.
    }
  };

  if (isPending) return <Skeleton className="h-[72vh] w-full rounded-none" />;
  if (isError || !data) {
    return (
      <p className="px-4 py-24 text-center text-muted-foreground">
        This title could not be loaded.
      </p>
    );
  }

  return (
    <article className="pb-20">
      <div className="relative h-[50vh] w-full overflow-hidden md:h-[66vh]">
        {data.backdrop && (
          <img
            src={data.backdrop}
            alt={`${data.title} backdrop`}
            className="h-full w-full scale-[1.02] object-cover object-center"
          />
        )}
        <div className="hero-fade absolute inset-0" />
        <div className="hero-fade-side absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto -mt-36 flex max-w-[1600px] flex-col gap-8 px-4 md:flex-row md:items-end md:px-8">
        {data.poster && (
          <img
            src={data.poster}
            alt={`${data.title} poster`}
            className="poster-shadow w-40 shrink-0 rounded-2xl ring-1 ring-white/15 md:w-64"
          />
        )}

        <div className="max-w-3xl pb-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary backdrop-blur-md">
            <Film className="size-3.5" />
            {data.mediaType === "tv" ? "TV Series" : "Feature Film"}
          </div>

          <h1 className="mt-3 text-4xl leading-[0.95] sm:text-5xl md:text-7xl">{data.title}</h1>
          {data.tagline && (
            <p className="mt-2 text-sm italic text-foreground/75 md:text-base">{data.tagline}</p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-medium text-muted-foreground sm:text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-semibold text-foreground tabular-nums backdrop-blur-md">
              <Star className="size-4 fill-primary text-primary" />
              {data.rating.toFixed(1)}
            </span>
            {data.year && (
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 tabular-nums">
                {data.year}
              </span>
            )}
            {data.runtime ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 tabular-nums">
                <Clock className="size-3.5 text-primary" />
                {data.runtime} min
              </span>
            ) : null}
            {data.seasons ? (
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 tabular-nums">
                {data.seasons} {data.seasons === 1 ? "season" : "seasons"}
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {data.genres.map((g) => (
              <Badge
                key={g}
                variant="secondary"
                className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-xs font-medium"
              >
                {g}
              </Badge>
            ))}
          </div>

          <p className="mt-5 leading-relaxed text-foreground/80">{data.overview}</p>

          {/* ── Action buttons ── */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            {/* Play — opens player */}
            <Button
              asChild
              size="lg"
              className="h-12 gap-2.5 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-[0_10px_30px_-8px_oklch(0.82_0.16_80/0.55)] transition-transform hover:scale-[1.02] hover:bg-primary/90"
            >
              <Link
                to="/watch/$mediaType/$id"
                params={{ mediaType, id }}
                search={{ server: selectedServer }}
              >
                <Play className="size-4 fill-current" />
                Watch Now
              </Link>
            </Button>

            <Button
              type="button"
              size="lg"
              variant={isInWatchlist(data.mediaType, data.id) ? "default" : "secondary"}
              className="h-12 gap-2 rounded-full border border-white/15 px-6 text-sm font-semibold"
              onClick={() => {
                if (!isSignedIn) {
                  void navigate({ to: "/account" });
                  return;
                }
                void toggleWatchlist({
                  media_id: data.id,
                  media_type: data.mediaType,
                  title: data.title,
                  poster: data.poster,
                  backdrop: data.backdrop,
                  rating: data.rating,
                  year: data.year,
                });
              }}
            >
              {isInWatchlist(data.mediaType, data.id) ? (
                <>
                  <Check className="size-4" />
                  In Want to Watch
                </>
              ) : (
                <>
                  <Bookmark className="size-4" />
                  Want to Watch
                </>
              )}
            </Button>

            {/* Server selector before launching player */}
            <div className="relative">
              <Server className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-primary" />
              <select
                aria-label="Choose streaming server"
                value={selectedServer}
                onChange={(e) => handleServerChange(e.target.value)}
                className="h-12 appearance-none rounded-full border border-white/15 bg-card/80 pl-10 pr-10 text-sm font-medium text-foreground backdrop-blur-md transition-colors focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {EMBED_SERVERS.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    Server {idx + 1}: {s.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>

            {/* Download — opens VidVault external downloader */}
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="h-12 gap-2 rounded-full border border-white/15 bg-white/[0.08] px-6 hover:bg-white/[0.15]"
            >
              <a
                href={buildDownloadUrl({
                  mediaType: data.mediaType === "tv" ? "tv" : "movie",
                  id: String(data.id),
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Download className="size-4" />
                Download
              </a>
            </Button>

            {/* Trailer — opens YouTube */}
            {data.trailerUrl && (
              <Button
                asChild
                size="lg"
                variant="secondary"
                className="h-12 gap-2 rounded-full border border-white/10 bg-white/[0.08] px-6 hover:bg-white/[0.15]"
              >
                <a href={data.trailerUrl} target="_blank" rel="noreferrer">
                  <Youtube className="size-4" />
                  Trailer
                </a>
              </Button>
            )}

            {/* Where to Watch — toggles providers panel */}
            <Button
              id="where-to-watch-btn"
              size="lg"
              variant="outline"
              className="h-12 gap-2 rounded-full border-white/15 bg-transparent px-6 hover:bg-white/[0.06]"
              onClick={() => setShowProviders((v) => !v)}
            >
              <Tv className="size-4" />
              Where to watch
            </Button>
          </div>

          {/* Providers panel — revealed by toggle */}
          {showProviders && (
            <div className="glass-panel mt-6 rounded-2xl p-5">
              {data.watch.providers.length > 0 ? (
                <>
                  <h2 className="mb-4 text-sm uppercase tracking-widest text-muted-foreground">
                    Available on{data.watch.region ? ` (${data.watch.region})` : ""}
                  </h2>
                  <div className="flex flex-wrap gap-3">
                    {data.watch.providers.map((p, i) => (
                      <a
                        key={`${p.id}-${p.kind}-${i}`}
                        href={data.watch.link ?? "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-card/80 px-3.5 py-2 text-sm transition-colors hover:border-primary/60"
                      >
                        {p.logo && (
                          <img
                            src={p.logo}
                            alt={p.name}
                            className="size-7 rounded-md"
                            loading="lazy"
                          />
                        )}
                        <span>
                          {p.name}
                          <span className="ml-2 text-xs text-muted-foreground">{p.kind}</span>
                        </span>
                      </a>
                    ))}
                  </div>
                </>
              ) : (
                <div className="py-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    No streaming info available for your region.
                  </p>
                  {data.watch.link && (
                    <a
                      href={data.watch.link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-sm text-primary hover:underline"
                    >
                      Visit official site →
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {data.cast.length > 0 && (
        <section className="mx-auto mt-14 max-w-[1600px] px-4 md:px-8">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-5 w-1 rounded-full bg-primary" />
            <h2 className="text-2xl tracking-wide md:text-3xl">Top Cast</h2>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {data.cast.map((c) => (
              <div key={c.id} className="w-32 shrink-0 text-center sm:w-36">
                <div className="poster-shadow aspect-[2/3] overflow-hidden rounded-xl bg-muted ring-1 ring-white/10">
                  {c.photo ? (
                    <img
                      src={c.photo}
                      alt={c.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-muted-foreground">
                      <User className="size-8 opacity-40" />
                    </div>
                  )}
                </div>
                <p className="mt-2.5 line-clamp-1 text-sm font-semibold">{c.name}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{c.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
