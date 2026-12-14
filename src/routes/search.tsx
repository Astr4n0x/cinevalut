import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search } from "lucide-react";
import { getList } from "@/lib/tmdb.functions";
import { MediaCard } from "@/components/MediaCard";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Search Movies & Series — CineVault" },
      { name: "description", content: "Search across thousands of movies and TV series by title." },
      { property: "og:title", content: "Search Movies & Series — CineVault" },
      {
        property: "og:description",
        content: "Search across thousands of movies and TV series by title.",
      },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const fetchList = useServerFn(getList);
  const { data, isPending } = useQuery({
    queryKey: ["search", q],
    queryFn: () => fetchList({ data: { mediaType: "movie", path: "/search/multi", query: q } }),
    enabled: q.length > 0,
  });

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <div className="border-b border-white/[0.06] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Search className="size-3.5" />
          Catalog Search
        </div>
        <h1 className="mt-1 text-4xl md:text-5xl">{q ? `Results for "${q}"` : "Search Titles"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {q
            ? data?.items.length
              ? `Found ${data.items.length} matching titles`
              : "Searching across movies and series..."
            : "Press / or use the search bar above to find any movie or TV series."}
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {q && isPending
          ? Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl" />
            ))
          : data?.items.map((item) => (
              <MediaCard key={`${item.mediaType}-${item.id}`} item={item} fluid />
            ))}
      </div>

      {q && !isPending && !data?.items.length && (
        <div className="mt-12 rounded-2xl border border-white/[0.08] bg-card/50 p-10 text-center">
          <p className="text-base font-medium text-foreground">
            No titles matched &ldquo;{q}&rdquo;
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try checking the spelling or searching with a shorter keyword.
          </p>
        </div>
      )}
    </div>
  );
}
