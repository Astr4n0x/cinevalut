import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Bookmark, Check, Clock, Play, Sparkles, Star, Tv, User, Youtube } from "lucide-react";
import { getAnimeDetail, type AnimeAudioType } from "@/lib/anime.functions";
import { useWatchlist } from "@/lib/watchlist";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/anime/$id")({
  head: () => ({
    meta: [
      { title: "Anime Details — CineVault" },
      {
        name: "description",
        content: "Synopsis, score, episodes, genres and voice cast for this anime.",
      },
      { property: "og:title", content: "Anime Details — CineVault" },
      { property: "og:description", content: "Synopsis, score, episodes, genres and voice cast." },
    ],
  }),
  component: AnimeDetailPage,
});

function AnimeDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const fetchDetail = useServerFn(getAnimeDetail);
  const { isSignedIn, isInWatchlist, toggleWatchlist } = useWatchlist();
  const { data, isPending, isError } = useQuery({
    queryKey: ["anime-detail", id],
    queryFn: () => fetchDetail({ data: { id: Number(id) } }),
  });

  const [audio, setAudio] = useState<AnimeAudioType>("sub");

  if (isPending) return <Skeleton className="h-[72vh] w-full rounded-none" />;
  if (isError || !data) {
    return (
      <p className="px-4 py-24 text-center text-muted-foreground">
        This anime could not be loaded.
      </p>
    );
  }

  return (
    <article className="pb-20">
      <div className="relative h-[50vh] w-full overflow-hidden md:h-[66vh]">
        {(data.backdrop || data.poster) && (
          <img
            src={data.backdrop || data.poster || ""}
            alt={`${data.title} backdrop`}
            className="h-full w-full scale-[1.02] object-cover object-[center_25%]"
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
            <Sparkles className="size-3.5" />
            {data.format ? `${data.format} Anime` : "Anime"}
          </div>

          <h1 className="mt-3 text-4xl leading-[0.95] sm:text-5xl md:text-7xl">{data.title}</h1>
          {data.titleJapanese && data.titleJapanese !== data.title && (
            <p className="mt-2 text-sm italic text-foreground/75 md:text-base">
              {data.titleJapanese}
            </p>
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
            {data.duration && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 tabular-nums">
                <Clock className="size-3.5 text-primary" />
                {data.duration}
              </span>
            )}
            {data.episodes ? (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 tabular-nums">
                <Tv className="size-3.5 text-primary" />
                {data.episodes} {data.episodes === 1 ? "episode" : "episodes"}
              </span>
            ) : null}
            {data.status && (
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1">
                {data.status}
              </span>
            )}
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

          {data.studios.length > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              Studio: <span className="font-medium text-foreground">{data.studios.join(", ")}</span>
            </p>
          )}

          <p className="mt-5 leading-relaxed text-foreground/80">{data.overview}</p>

          {/* Action buttons */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button
              asChild
              size="lg"
              className="h-12 gap-2.5 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground shadow-[0_10px_30px_-8px_oklch(0.82_0.16_80/0.55)] transition-transform hover:scale-[1.02] hover:bg-primary/90"
            >
              <Link to="/anime/watch/$id" params={{ id }} search={{ ep: 1, audio }}>
                <Play className="size-4 fill-current" />
                Watch Now
              </Link>
            </Button>

            <Button
              type="button"
              size="lg"
              variant={isInWatchlist("anime", data.id) ? "default" : "secondary"}
              className="h-12 gap-2 rounded-full border border-white/15 px-6 text-sm font-semibold"
              onClick={() => {
                if (!isSignedIn) {
                  void navigate({ to: "/account" });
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

            {/* Sub / Dub audio preference */}
            <div
              className="inline-flex h-12 items-center rounded-full border border-white/15 bg-card/80 p-1 backdrop-blur-md"
              role="radiogroup"
              aria-label="Audio language"
            >
              {(["sub", "dub"] as const).map((option) => {
                const active = audio === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setAudio(option)}
                    className={
                      active
                        ? "h-full rounded-full bg-primary px-4 text-xs font-bold uppercase tracking-wider text-primary-foreground transition-colors cursor-pointer"
                        : "h-full rounded-full px-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    }
                  >
                    {option}
                  </button>
                );
              })}
            </div>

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
          </div>
        </div>
      </div>

      {data.characters.length > 0 && (
        <section className="mx-auto mt-14 max-w-[1600px] px-4 md:px-8">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-5 w-1 rounded-full bg-primary" />
            <h2 className="text-2xl tracking-wide md:text-3xl">Characters &amp; Voice Cast</h2>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {data.characters.map((c) => (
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
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {c.voiceActor || c.role}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
