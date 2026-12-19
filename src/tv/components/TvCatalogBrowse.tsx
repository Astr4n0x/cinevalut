import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getGenres, getList, type MediaType } from "@/lib/tmdb.functions";
import { TvHeroBanner, type TvHeroData } from "@/tv/components/TvHeroBanner";
import { TvStaticRow, TvTmdbRow, mediaItemToTvCard } from "@/tv/components/TvMediaRow";
import { useTvFocusable } from "@/tv/focus";

function GenreChip({
  id,
  label,
  selected,
  onSelect,
}: {
  id: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id,
    group: "chips",
    rowGroup: "tv-genre-chips",
    onSelect,
  });

  return (
    <button
      ref={ref}
      type="button"
      className={`tv-chip ${selected ? "is-selected" : ""}`}
      {...focusProps}
    >
      {label}
    </button>
  );
}

export function TvCatalogBrowse({
  mediaType,
  popularPath,
  topRatedPath,
  extraPath,
  extraTitle,
}: {
  mediaType: MediaType;
  popularPath: string;
  topRatedPath: string;
  extraPath: string;
  extraTitle: string;
}) {
  const navigate = useNavigate();
  const fetchGenres = useServerFn(getGenres);
  const fetchList = useServerFn(getList);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);

  const { data: genres } = useQuery({
    queryKey: ["tv-genres", mediaType],
    queryFn: () => fetchGenres({ data: { mediaType } }),
    staleTime: 60 * 60_000,
  });

  const { data: popularData, isPending: popularPending } = useQuery({
    queryKey: ["tv-browse-hero", mediaType, popularPath],
    queryFn: () => fetchList({ data: { mediaType, path: popularPath } }),
    staleTime: 10 * 60_000,
  });

  const { data: filteredData, isPending: filteredPending } = useQuery({
    queryKey: ["tv-browse-genre", mediaType, selectedGenre],
    queryFn: () =>
      fetchList({
        data: {
          mediaType,
          path: `/discover/${mediaType}`,
          genreId: selectedGenre ?? undefined,
        },
      }),
    enabled: selectedGenre !== null,
    staleTime: 10 * 60_000,
  });

  const firstItem = popularData?.items[0];
  const heroItem: TvHeroData | null = firstItem
    ? {
        id: firstItem.id,
        kind: firstItem.mediaType,
        title: firstItem.title,
        overview: firstItem.overview,
        backdrop: firstItem.backdrop,
        rating: firstItem.rating,
        year: firstItem.year,
      }
    : null;

  const activeGenreName = genres?.find((g) => g.id === selectedGenre)?.name ?? "Selected Genre";

  return (
    <div>
      <TvHeroBanner
        item={heroItem}
        isPending={popularPending}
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

      {genres && genres.length > 0 && (
        <div className="tv-chips" style={{ paddingTop: 28 }}>
          <GenreChip
            id={`tv-chip-${mediaType}-all`}
            label="All"
            selected={selectedGenre === null}
            onSelect={() => setSelectedGenre(null)}
          />
          {genres.slice(0, 12).map((g) => (
            <GenreChip
              key={g.id}
              id={`tv-chip-${mediaType}-${g.id}`}
              label={g.name}
              selected={selectedGenre === g.id}
              onSelect={() => setSelectedGenre(g.id)}
            />
          ))}
        </div>
      )}

      {selectedGenre !== null ? (
        <TvStaticRow
          rowId={`tv-genre-row-${mediaType}-${selectedGenre}`}
          title={`${activeGenreName} ${mediaType === "tv" ? "Series" : "Movies"}`}
          items={(filteredData?.items ?? []).map(mediaItemToTvCard)}
          isPending={filteredPending}
        />
      ) : (
        <>
          <TvStaticRow
            rowId={`tv-${mediaType}-popular`}
            title={mediaType === "tv" ? "Popular Series" : "Popular Movies"}
            items={(popularData?.items ?? []).map(mediaItemToTvCard)}
            isPending={popularPending}
          />
          <TvTmdbRow
            rowId={`tv-${mediaType}-top`}
            title={mediaType === "tv" ? "Top Rated Series" : "Top Rated Movies"}
            mediaType={mediaType}
            path={topRatedPath}
          />
          <TvTmdbRow
            rowId={`tv-${mediaType}-extra`}
            title={extraTitle}
            mediaType={mediaType}
            path={extraPath}
          />
        </>
      )}
    </div>
  );
}
