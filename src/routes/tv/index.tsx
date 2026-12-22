import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getTrending } from "@/lib/tmdb.functions";
import { getAnimeHome } from "@/lib/anime.functions";
import { formatSeriesEpisodeTag, useWatchHistory } from "@/lib/watch-history";
import { TvHeroBanner, type TvHeroData } from "@/tv/components/TvHeroBanner";
import {
  TvStaticRow,
  TvTmdbRow,
  animeItemToTvCard,
  mediaItemToTvCard,
  type TvCardData,
} from "@/tv/components/TvMediaRow";

export const Route = createFileRoute("/tv/")({
  component: TvHomePage,
});

function TvHomePage() {
  const navigate = useNavigate();
  const fetchTrending = useServerFn(getTrending);
  const fetchAnimeHome = useServerFn(getAnimeHome);
  const { items: watchHistory, isSignedIn } = useWatchHistory();

  const recentCards: TvCardData[] = watchHistory.map((item) => {
    const tag = formatSeriesEpisodeTag(item);
    return {
      key: `recent-${item.media_key}`,
      id: item.media_id,
      kind: item.media_type,
      title: item.title,
      poster: item.poster,
      rating: item.rating,
      subtitle: [
        tag,
        item.year,
        item.media_type === "tv" ? "Series" : item.media_type === "anime" ? "Anime" : "Movie",
      ]
        .filter(Boolean)
        .join(" · "),
      tag,
      season: item.season,
      episode: item.episode,
      audio: item.audio,
    };
  });

  const {
    data: trending,
    isPending: trendingPending,
    isError: trendingError,
    refetch: refetchTrending,
  } = useQuery({
    queryKey: ["tv-trending"],
    queryFn: () => fetchTrending(),
    staleTime: 10 * 60_000,
    retry: 2,
  });

  const {
    data: animeHome,
    isPending: animePending,
    isError: animeError,
    refetch: refetchAnime,
  } = useQuery({
    queryKey: ["tv-anime-home-preview"],
    queryFn: () => fetchAnimeHome(),
    staleTime: 10 * 60_000,
    retry: 2,
  });

  const featured = trending?.[0];
  const heroItem: TvHeroData | null = featured
    ? {
        id: featured.id,
        kind: featured.mediaType,
        title: featured.title,
        overview: featured.overview,
        backdrop: featured.backdrop,
        rating: featured.rating,
        year: featured.year,
      }
    : null;

  return (
    <div>
      <TvHeroBanner
        item={heroItem}
        isPending={trendingPending}
        onWatch={(item) => {
          void navigate({
            to: "/tv/watch/$mediaType/$id",
            params: { mediaType: item.kind === "tv" ? "tv" : "movie", id: String(item.id) },
          });
        }}
        onDetails={(item) => {
          void navigate({
            to: "/tv/title/$mediaType/$id",
            params: { mediaType: item.kind === "tv" ? "tv" : "movie", id: String(item.id) },
          });
        }}
      />

      {isSignedIn && recentCards.length > 0 && (
        <TvStaticRow rowId="tv-home-recent" title="Recently Watched" items={recentCards} />
      )}

      <TvStaticRow
        rowId="tv-home-trending"
        title="Trending This Week"
        items={(trending ?? []).map(mediaItemToTvCard)}
        isPending={trendingPending}
        isError={trendingError}
        onRetry={() => {
          void refetchTrending();
        }}
      />
      <TvTmdbRow
        rowId="tv-home-pop-movies"
        title="Popular Movies"
        mediaType="movie"
        path="/movie/popular"
      />
      <TvTmdbRow
        rowId="tv-home-pop-series"
        title="Popular Series"
        mediaType="tv"
        path="/tv/popular"
      />
      <TvTmdbRow
        rowId="tv-home-top-movies"
        title="Top Rated Movies"
        mediaType="movie"
        path="/movie/top_rated"
      />
      <TvStaticRow
        rowId="tv-home-anime"
        title="Top Airing Anime"
        items={(animeHome?.airing ?? []).map(animeItemToTvCard)}
        isPending={animePending}
        isError={animeError}
        onRetry={() => {
          void refetchAnime();
        }}
      />
    </div>
  );
}
