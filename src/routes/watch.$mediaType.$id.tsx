import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useMemo } from "react";
import { ChevronDown, Info, Star } from "lucide-react";
import { getDetail, getTvSeasons } from "@/lib/tmdb.functions";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

const NEXSTREAM_KEY = "nx_753f6c7ae019dd2a39a45ff0e2e7d60e";

export const Route = createFileRoute("/watch/$mediaType/$id")({
  head: () => ({
    meta: [
      { title: "Watch — CineVault" },
      { name: "description", content: "Stream this title for free via CineVault." },
    ],
  }),
  component: PlayerPage,
});

function buildEmbedUrl(mediaType: string, id: string, season: number, episode: number) {
  if (mediaType === "tv") {
    return `https://api.codespecters.com/embed/tv/${id}/${season}/${episode}?apikey=${NEXSTREAM_KEY}`;
  }
  return `https://api.codespecters.com/embed/movie/${id}?apikey=${NEXSTREAM_KEY}`;
}

function PlayerPage() {
  const { mediaType, id } = Route.useParams();
  const isTV = mediaType === "tv";

  const fetchDetail = useServerFn(getDetail);
  const fetchSeasons = useServerFn(getTvSeasons);

  const { data: detail, isPending: detailPending } = useQuery({
    queryKey: ["detail", mediaType, id],
    queryFn: () => fetchDetail({ data: { mediaType: isTV ? "tv" : "movie", id: Number(id) } }),
  });

  const { data: seasons } = useQuery({
    queryKey: ["seasons", id],
    queryFn: () => fetchSeasons({ data: { id: Number(id) } }),
    enabled: isTV,
  });

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);

  const currentSeason = useMemo(
    () => seasons?.find((s) => s.number === season),
    [seasons, season]
  );

  const episodeCount = currentSeason?.episodeCount ?? 1;
  const episodes = useMemo(
    () => Array.from({ length: episodeCount }, (_, i) => i + 1),
    [episodeCount]
  );

  const embedUrl = buildEmbedUrl(mediaType, id, season, episode);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Main Column (Player + Details) */}
        <div className="flex-1 w-full max-w-[1100px]">
          <div className="overflow-hidden rounded-xl bg-black aspect-video shadow-lg ring-1 ring-border">
            <iframe
              key={embedUrl}
              src={embedUrl}
              className="w-full h-full border-none"
              allowFullScreen
              allow="autoplay; fullscreen; picture-in-picture"
              title={`Watch ${detail?.title ?? "title"}`}
            />
          </div>

          <div className="mt-5">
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
                  {isTV && <span className="rounded bg-primary/20 px-2 py-0.5 font-medium text-primary">S{season} E{episode}</span>}
                </div>
                
                <div className="mt-5 flex gap-3">
                   <Button asChild variant="secondary" className="gap-2">
                     <Link to="/title/$mediaType/$id" params={{ mediaType, id }}>
                       <Info className="size-4" />
                       More Info
                     </Link>
                   </Button>
                </div>
                
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground md:text-base max-w-3xl">
                  {detail?.overview}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar (Episodes for TV / Cast for Movie) */}
        <div className="w-full shrink-0 lg:w-[350px] xl:w-[400px]">
          {isTV ? (
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
              <h2 className="mb-5 text-xl font-semibold">Episodes</h2>
              
              <div className="space-y-5">
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="season-select">
                    Season
                  </label>
                  <div className="relative">
                    <select
                      id="season-select"
                      className="w-full appearance-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors"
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
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground" htmlFor="episode-select">
                    Episode
                  </label>
                  <div className="relative">
                    <select
                      id="episode-select"
                      className="w-full appearance-none rounded-lg border border-input bg-background px-4 py-2.5 text-sm font-medium focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors"
                      value={episode}
                      onChange={(e) => setEpisode(Number(e.target.value))}
                    >
                      {episodes.map((ep) => (
                        <option key={ep} value={ep}>
                          Episode {ep}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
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
                   {detail?.cast?.slice(0, 6).map(c => (
                     <div key={c.id} className="flex items-center gap-4">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-muted">
                           {c.photo ? <img src={c.photo} alt={c.name} className="h-full w-full object-cover" /> : null}
                        </div>
                        <div className="flex flex-col overflow-hidden">
                           <span className="truncate text-sm font-semibold">{c.name}</span>
                           <span className="truncate text-xs text-muted-foreground">{c.character}</span>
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
