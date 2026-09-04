import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { getGenres, getList, type MediaType } from "@/lib/tmdb.functions";
import { MediaCard } from "./MediaCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function BrowseGrid({ mediaType, heading }: { mediaType: MediaType; heading: string }) {
  const fetchGenres = useServerFn(getGenres);
  const fetchList = useServerFn(getList);
  const [genreId, setGenreId] = useState<number | undefined>();
  const [page, setPage] = useState(1);

  const genres = useQuery({
    queryKey: ["genres", mediaType],
    queryFn: () => fetchGenres({ data: { mediaType } }),
    staleTime: 60 * 60_000,
  });

  const list = useQuery({
    queryKey: ["browse", mediaType, genreId ?? null, page],
    queryFn: () => fetchList({ data: { mediaType, path: `/discover/${mediaType}`, genreId, page } }),
    staleTime: 5 * 60_000,
  });

  const pick = (id?: number) => {
    setGenreId(id);
    setPage(1);
  };

  return (
    <div className="px-4 py-8 md:px-8">
      <h1 className="text-4xl md:text-5xl">{heading}</h1>
      <p className="mt-1 text-sm text-muted-foreground">Browse by category and discover something new.</p>

      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2">
        <Button variant={genreId ? "secondary" : "default"} size="sm" onClick={() => pick(undefined)}>
          All
        </Button>
        {genres.data?.map((g) => (
          <Button
            key={g.id}
            size="sm"
            variant={genreId === g.id ? "default" : "secondary"}
            className="shrink-0"
            onClick={() => pick(g.id)}
          >
            {g.name}
          </Button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-2 justify-items-center gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {list.isPending
          ? Array.from({ length: 18 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-[150px] rounded-lg sm:w-[180px]" />
            ))
          : list.data?.items.map((item) => <MediaCard key={item.id} item={item} />)}
      </div>

      {list.isError && (
        <p className="mt-8 text-sm text-muted-foreground">
          Couldn't load titles right now. Please try again in a moment.
        </p>
      )}

      <div className="mt-10 flex items-center justify-center gap-4">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          Previous
        </Button>
        <span className="text-sm text-muted-foreground">Page {page}</span>
        <Button
          variant="secondary"
          disabled={!!list.data && page >= list.data.totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
