import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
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
    queryFn: () =>
      fetchList({ data: { mediaType, path: `/discover/${mediaType}`, genreId, page } }),
    staleTime: 5 * 60_000,
  });

  const pick = (id?: number) => {
    setGenreId(id);
    setPage(1);
  };

  const activeGenreName = genres.data?.find((g) => g.id === genreId)?.name;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkles className="size-3.5" />
            Curated Library
          </div>
          <h1 className="mt-1 text-4xl md:text-6xl">
            {heading}
            {activeGenreName ? (
              <span className="ml-3 text-2xl text-muted-foreground md:text-3xl">
                / {activeGenreName}
              </span>
            ) : null}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse by genre and stream instantly across multiple servers.
          </p>
        </div>

        {list.data?.totalPages ? (
          <span className="self-start rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums sm:self-auto">
            Page {page} of {list.data.totalPages}
          </span>
        ) : null}
      </div>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-2">
        <Button
          variant={genreId ? "secondary" : "default"}
          size="sm"
          className="shrink-0 rounded-full px-4"
          onClick={() => pick(undefined)}
        >
          All Genres
        </Button>
        {genres.data?.map((g) => (
          <Button
            key={g.id}
            size="sm"
            variant={genreId === g.id ? "default" : "secondary"}
            className="shrink-0 rounded-full px-4"
            onClick={() => pick(g.id)}
          >
            {g.name}
          </Button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {list.isPending
          ? Array.from({ length: 18 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl" />
            ))
          : list.data?.items.map((item) => <MediaCard key={item.id} item={item} fluid />)}
      </div>

      {list.isError && (
        <p className="mt-8 text-sm text-muted-foreground">
          Couldn&apos;t load titles right now. Please try again in a moment.
        </p>
      )}

      <div className="mt-12 flex items-center justify-center gap-3">
        <Button
          variant="secondary"
          className="gap-1.5 rounded-full px-5"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Button>
        <span className="rounded-full border border-white/10 bg-card px-4 py-1.5 text-xs font-semibold tabular-nums">
          Page {page}
        </span>
        <Button
          variant="secondary"
          className="gap-1.5 rounded-full px-5"
          disabled={!!list.data && page >= list.data.totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
