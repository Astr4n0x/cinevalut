import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Star } from "lucide-react";
import { getDetail } from "@/lib/tmdb.functions";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/title/$mediaType/$id")({
  head: () => ({
    meta: [
      { title: "Title Details — CineVault" },
      { name: "description", content: "Cast, rating, genres, runtime and synopsis for this movie or series." },
      { property: "og:title", content: "Title Details — CineVault" },
      { property: "og:description", content: "Cast, rating, genres, runtime and synopsis." },
    ],
  }),
  component: DetailPage,
});

function DetailPage() {
  const { mediaType, id } = Route.useParams();
  const fetchDetail = useServerFn(getDetail);
  const { data, isPending, isError } = useQuery({
    queryKey: ["detail", mediaType, id],
    queryFn: () => fetchDetail({ data: { mediaType: mediaType === "tv" ? "tv" : "movie", id: Number(id) } }),
  });

  if (isPending) return <Skeleton className="h-[70vh] w-full rounded-none" />;
  if (isError || !data)
    return <p className="px-4 py-20 text-center text-muted-foreground">This title could not be loaded.</p>;

  return (
    <article className="pb-20">
      <div className="relative h-[46vh] w-full md:h-[62vh]">
        {data.backdrop && (
          <img src={data.backdrop} alt={`${data.title} backdrop`} className="h-full w-full object-cover" />
        )}
        <div className="hero-fade absolute inset-0" />
      </div>

      <div className="-mt-28 relative z-10 flex flex-col gap-8 px-4 md:flex-row md:px-8">
        {data.poster && (
          <img
            src={data.poster}
            alt={`${data.title} poster`}
            className="poster-shadow w-40 shrink-0 rounded-xl ring-1 ring-border md:w-60"
          />
        )}
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-6xl">{data.title}</h1>
          {data.tagline && <p className="mt-1 italic text-muted-foreground">{data.tagline}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Star className="size-4 fill-primary text-primary" />
              {data.rating.toFixed(1)}
            </span>
            <span>{data.year}</span>
            {data.runtime ? <span>{data.runtime} min</span> : null}
            {data.seasons ? <span>{data.seasons} seasons</span> : null}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {data.genres.map((g) => (
              <Badge key={g} variant="secondary">
                {g}
              </Badge>
            ))}
          </div>
          <p className="mt-5 leading-relaxed text-muted-foreground">{data.overview}</p>
        </div>
      </div>

      {data.cast.length > 0 && (
        <section className="mt-12 px-4 md:px-8">
          <h2 className="mb-4 text-2xl">Top Cast</h2>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {data.cast.map((c) => (
              <div key={c.id} className="w-32 shrink-0 text-center">
                <div className="aspect-[2/3] overflow-hidden rounded-lg bg-muted">
                  {c.photo && <img src={c.photo} alt={c.name} loading="lazy" className="h-full w-full object-cover" />}
                </div>
                <p className="mt-2 line-clamp-1 text-sm font-medium">{c.name}</p>
                <p className="line-clamp-1 text-xs text-muted-foreground">{c.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
