import { createFileRoute } from "@tanstack/react-router";
import { TvCatalogBrowse } from "@/tv/components/TvCatalogBrowse";

export const Route = createFileRoute("/tv/movies")({
  component: () => (
    <TvCatalogBrowse
      mediaType="movie"
      popularPath="/movie/popular"
      topRatedPath="/movie/top_rated"
      extraPath="/movie/now_playing"
      extraTitle="Now Playing"
    />
  ),
});
