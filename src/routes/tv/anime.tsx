import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getAnimeHome } from "@/lib/anime.functions";
import { TvHeroBanner, type TvHeroData } from "@/tv/components/TvHeroBanner";
import { TvStaticRow, animeItemToTvCard } from "@/tv/components/TvMediaRow";

export const Route = createFileRoute("/tv/anime")({
  component: TvAnimePage,
});

function TvAnimePage() {
  const navigate = useNavigate();
  const fetchAnimeHome = useServerFn(getAnimeHome);
  const { data, isPending } = useQuery({
    queryKey: ["tv-anime-home"],
    queryFn: () => fetchAnimeHome(),
    staleTime: 10 * 60_000,
  });

  const featured = data?.trending?.[0] ?? data?.airing?.[0];
  const heroItem: TvHeroData | null = featured
    ? {
        id: featured.id,
        kind: "anime",
        title: featured.title,
        overview: featured.overview,
        backdrop: featured.backdrop ?? featured.poster,
        rating: featured.rating,
        year: featured.year,
        extraLabel: featured.episodes ? `${featured.episodes} Episodes` : featured.format,
      }
    : null;

  return (
    <div>
      <TvHeroBanner
        item={heroItem}
        isPending={isPending}
        onWatch={(item) => {
          void navigate({
            to: "/tv/anime-watch/$id",
            params: { id: String(item.id) },
            search: { ep: 1, audio: "sub" },
          });
        }}
        onDetails={(item) => {
          void navigate({
            to: "/tv/anime-detail/$id",
            params: { id: String(item.id) },
          });
        }}
      />

      <TvStaticRow
        rowId="tv-anime-airing"
        title="Top Airing"
        items={(data?.airing ?? []).map(animeItemToTvCard)}
        isPending={isPending}
      />
      <TvStaticRow
        rowId="tv-anime-top"
        title="Top Rated Anime"
        items={(data?.top ?? []).map(animeItemToTvCard)}
        isPending={isPending}
      />
      <TvStaticRow
        rowId="tv-anime-popular"
        title="Most Popular"
        items={(data?.popular ?? []).map(animeItemToTvCard)}
        isPending={isPending}
      />
      <TvStaticRow
        rowId="tv-anime-action"
        title="Action Anime"
        items={(data?.action ?? []).map(animeItemToTvCard)}
        isPending={isPending}
      />
      <TvStaticRow
        rowId="tv-anime-fantasy"
        title="Fantasy Anime"
        items={(data?.fantasy ?? []).map(animeItemToTvCard)}
        isPending={isPending}
      />
      <TvStaticRow
        rowId="tv-anime-movies"
        title="Anime Movies"
        items={(data?.movies ?? []).map(animeItemToTvCard)}
        isPending={isPending}
      />
    </div>
  );
}
