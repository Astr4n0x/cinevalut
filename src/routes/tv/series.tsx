import { createFileRoute } from "@tanstack/react-router";
import { TvCatalogBrowse } from "@/tv/components/TvCatalogBrowse";

export const Route = createFileRoute("/tv/series")({
  component: () => (
    <TvCatalogBrowse
      mediaType="tv"
      popularPath="/tv/popular"
      topRatedPath="/tv/top_rated"
      extraPath="/tv/on_the_air"
      extraTitle="On The Air"
    />
  ),
});
