import { createFileRoute } from "@tanstack/react-router";
import { BrowseGrid } from "@/components/BrowseGrid";

export const Route = createFileRoute("/movies")({
  head: () => ({
    meta: [
      { title: "All Movies by Genre — CineVault" },
      {
        name: "description",
        content: "Browse every movie by genre — action, comedy, horror, drama and more, with ratings and details.",
      },
      { property: "og:title", content: "All Movies by Genre — CineVault" },
      { property: "og:description", content: "Browse every movie by genre with ratings, posters and details." },
    ],
  }),
  component: () => <BrowseGrid mediaType="movie" heading="Movies" />,
});
