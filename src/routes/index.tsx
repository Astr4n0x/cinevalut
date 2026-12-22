import { createFileRoute } from "@tanstack/react-router";
import { HeroCarousel } from "@/components/HeroCarousel";
import { MediaRow } from "@/components/MediaRow";
import { RecentWatchedRow } from "@/components/RecentWatchedRow";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CineVault - Movies & Series Discovery" },
      {
        name: "description",
        content:
          "Browse trending movies and TV series, explore every genre and find your next watch on CineVault.",
      },
      { property: "og:title", content: "CineVault - Movies & Series Discovery" },
      {
        property: "og:description",
        content: "Trending films, top-rated series and every genre in one dark, cinematic library.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="pb-16">
      <HeroCarousel />
      <div className="relative z-10 -mt-4">
        <RecentWatchedRow />
        <MediaRow title="Popular Movies" mediaType="movie" path="/movie/popular" />
        <MediaRow title="Popular Series" mediaType="tv" path="/tv/popular" />
        <MediaRow title="Top Rated Movies" mediaType="movie" path="/movie/top_rated" />
        <MediaRow title="Action" mediaType="movie" path="/discover/movie" genreId={28} />
        <MediaRow title="Comedy" mediaType="movie" path="/discover/movie" genreId={35} />
        <MediaRow title="Horror" mediaType="movie" path="/discover/movie" genreId={27} />
        <MediaRow title="Animation" mediaType="movie" path="/discover/movie" genreId={16} />
        <MediaRow title="Drama Series" mediaType="tv" path="/discover/tv" genreId={18} />
        <MediaRow
          title="Sci-Fi & Fantasy Series"
          mediaType="tv"
          path="/discover/tv"
          genreId={10765}
        />
        <MediaRow title="On The Air" mediaType="tv" path="/tv/on_the_air" />
      </div>
    </div>
  );
}
