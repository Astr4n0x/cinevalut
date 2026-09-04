import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getList } from "@/lib/tmdb.functions";
import { MediaCard } from "@/components/MediaCard";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({ q: typeof search["q"] === "string" ? search["q"] : "" }),
  head: () => ({
    meta: [
      { title: "Search Movies & Series — CineVault" },
      { name: "description", content: "Search across thousands of movies and TV series by title." },
      { property: "og:title", content: "Search Movies & Series — CineVault" },
      { property: "og:description", content: "Search across thousands of movies and TV series by title." },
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
    <div className="px-4 py-8 md:px-8">
      <h1 className="text-4xl">Search</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {q ? `Results for "${q}"` : "Type a title in the search box above."}
      </p>
      <div className="mt-8 grid grid-cols-2 justify-items-center gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {q && isPending
          ? Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-[150px] rounded-lg sm:w-[180px]" />
            ))
          : data?.items.map((item) => <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />)}
      </div>
      {q && !isPending && !data?.items.length && (
        <p className="mt-8 text-sm text-muted-foreground">No titles matched that search.</p>
      )}
    </div>
  );
}
