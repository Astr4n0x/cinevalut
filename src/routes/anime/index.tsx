import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAnimeHome } from "@/lib/anime.functions";
import { AnimeHeroCarousel } from "@/components/AnimeHeroCarousel";
import { AnimeRow } from "@/components/AnimeRow";

export const Route = createFileRoute("/anime/")({
  head: () => ({
    meta: [
      { title: "Anime — CineVault" },
      {
        name: "description",
        content:
          "Discover airing, top-rated and popular anime across every genre and stream subbed or dubbed episodes.",
      },
      { property: "og:title", content: "Anime — CineVault" },
      {
        property: "og:description",
        content: "Dedicated anime discovery and streaming library, separate from movies & series.",
      },
    ],
  }),
  component: AnimeHome,
});

function AnimeHome() {
  const fetchHome = useServerFn(getAnimeHome);
  const { data, isPending, isError } = useQuery({
    queryKey: ["anime-home"],
    queryFn: () => fetchHome(),
    staleTime: 10 * 60_000,
  });

  return (
    <div className="pb-16">
      <AnimeHeroCarousel items={data?.trending ?? []} isPending={isPending} />

      {isError && (
        <div className="mx-auto max-w-[1600px] px-4 pt-8 md:px-8">
          <p className="rounded-xl border border-white/10 bg-card/60 p-6 text-sm text-muted-foreground">
            Could not load anime catalog right now. Please try again in a moment.
          </p>
        </div>
      )}

      <div className="relative z-10 -mt-4">
        <AnimeRow title="Top Airing" items={data?.airing ?? []} isPending={isPending} />
        <AnimeRow title="Top Rated Anime" items={data?.top ?? []} isPending={isPending} />
        <AnimeRow title="Most Popular" items={data?.popular ?? []} isPending={isPending} />
        <AnimeRow title="Action" items={data?.action ?? []} isPending={isPending} genre="Action" />
        <AnimeRow
          title="Adventure"
          items={data?.adventure ?? []}
          isPending={isPending}
          genre="Adventure"
        />
        <AnimeRow
          title="Fantasy"
          items={data?.fantasy ?? []}
          isPending={isPending}
          genre="Fantasy"
        />
        <AnimeRow title="Comedy" items={data?.comedy ?? []} isPending={isPending} genre="Comedy" />
        <AnimeRow title="Drama" items={data?.drama ?? []} isPending={isPending} genre="Drama" />
        <AnimeRow title="Sci-Fi" items={data?.scifi ?? []} isPending={isPending} genre="Sci-Fi" />
        <AnimeRow title="Anime Movies" items={data?.movies ?? []} isPending={isPending} />
      </div>
    </div>
  );
}
