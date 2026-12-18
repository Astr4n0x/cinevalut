import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, Search, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getAnimeGenres, getAnimeList } from "@/lib/anime.functions";
import { AnimeCard } from "@/components/AnimeCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/anime/browse")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { genre?: string | undefined; q?: string | undefined } => {
    const rawGenre = typeof search["genre"] === "string" ? search["genre"].trim() : "";
    const rawQ = typeof search["q"] === "string" ? search["q"].trim() : "";
    return {
      genre: rawGenre || undefined,
      q: rawQ || undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Browse Anime by Genre — CineVault" },
      {
        name: "description",
        content: "Explore anime series and films across every genre, or search by title.",
      },
      { property: "og:title", content: "Browse Anime by Genre — CineVault" },
      {
        property: "og:description",
        content: "Explore anime series and films across every genre with ratings and details.",
      },
    ],
  }),
  component: AnimeBrowsePage,
});

function AnimeBrowsePage() {
  const { genre, q } = Route.useSearch();
  const navigate = Route.useNavigate();

  const fetchGenres = useServerFn(getAnimeGenres);
  const fetchList = useServerFn(getAnimeList);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState(q ?? "");

  useEffect(() => {
    setSearchInput(q ?? "");
    setPage(1);
  }, [q, genre]);

  const genres = useQuery({
    queryKey: ["anime-genres"],
    queryFn: () => fetchGenres(),
    staleTime: 60 * 60_000,
  });

  const list = useQuery({
    queryKey: ["anime-browse", genre ?? null, q ?? null, page],
    queryFn: () =>
      fetchList({
        data: {
          kind: "discover",
          genre,
          query: q,
          page,
          limit: 24,
        },
      }),
    staleTime: 5 * 60_000,
  });

  const pickGenre = (nextGenre?: string) => {
    setPage(1);
    void navigate({
      search: { genre: nextGenre, q },
      replace: true,
    });
  };

  const submitSearch = (nextQ: string) => {
    const trimmed = nextQ.trim();
    setPage(1);
    void navigate({
      search: { genre, q: trimmed || undefined },
      replace: true,
    });
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkles className="size-3.5" />
            Curated Anime Library
          </div>
          <h1 className="mt-1 text-4xl md:text-6xl">
            Anime
            {genre ? (
              <span className="ml-3 text-2xl text-muted-foreground md:text-3xl">/ {genre}</span>
            ) : null}
            {q ? (
              <span className="ml-3 text-2xl text-muted-foreground md:text-3xl">
                / &ldquo;{q}&rdquo;
              </span>
            ) : null}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse anime by genre or title and stream subbed &amp; dubbed episodes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <form
            className="relative w-full sm:w-64"
            onSubmit={(e) => {
              e.preventDefault();
              submitSearch(searchInput);
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search anime..."
              aria-label="Search anime titles"
              className="h-9 rounded-full border-white/10 bg-white/[0.04] pl-9 pr-8 text-sm placeholder:text-muted-foreground/70 focus-visible:border-primary/60"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  submitSearch("");
                }}
                aria-label="Clear anime search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </form>

          {list.data?.totalPages ? (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums">
              Page {page} of {list.data.totalPages}
            </span>
          ) : null}
        </div>
      </div>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-2">
        <Button
          variant={genre ? "secondary" : "default"}
          size="sm"
          className="shrink-0 rounded-full px-4"
          onClick={() => pickGenre(undefined)}
        >
          All Genres
        </Button>
        {genres.data?.map((g) => (
          <Button
            key={g}
            size="sm"
            variant={genre === g ? "default" : "secondary"}
            className="shrink-0 rounded-full px-4"
            onClick={() => pickGenre(g)}
          >
            {g}
          </Button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {list.isPending
          ? Array.from({ length: 18 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl" />
            ))
          : list.data?.items.map((item) => <AnimeCard key={item.id} item={item} fluid />)}
      </div>

      {!list.isPending && !list.isError && !list.data?.items.length && (
        <div className="mt-12 rounded-2xl border border-white/[0.08] bg-card/50 p-10 text-center">
          <p className="text-base font-medium text-foreground">No matching anime found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing the genre filter or searching with a different keyword.
          </p>
        </div>
      )}

      {list.isError && (
        <p className="mt-8 text-sm text-muted-foreground">
          Couldn&apos;t load anime right now. Please try again in a moment.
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
