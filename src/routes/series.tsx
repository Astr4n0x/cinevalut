import { createFileRoute } from "@tanstack/react-router";
import { BrowseGrid } from "@/components/BrowseGrid";

export const Route = createFileRoute("/series")({
  head: () => ({
    meta: [
      { title: "All TV Series by Genre — CineVault" },
      {
        name: "description",
        content: "Explore TV series across every genre — drama, crime, sci-fi, animation and more.",
      },
      { property: "og:title", content: "All TV Series by Genre — CineVault" },
      { property: "og:description", content: "Explore TV series across every genre with ratings and details." },
    ],
  }),
  component: () => <BrowseGrid mediaType="tv" heading="Series" />,
});
