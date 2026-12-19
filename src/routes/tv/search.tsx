import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Delete, Search, Space, X } from "lucide-react";
import { getList } from "@/lib/tmdb.functions";
import { getAnimeList } from "@/lib/anime.functions";
import { TvStaticRow, animeItemToTvCard, mediaItemToTvCard } from "@/tv/components/TvMediaRow";
import { useTvFocusable } from "@/tv/focus";

export const Route = createFileRoute("/tv/search")({
  component: TvSearchPage,
});

const KEYBOARD_CHARS = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
  "O",
  "P",
  "Q",
  "R",
  "S",
  "T",
  "U",
  "V",
  "W",
  "X",
  "Y",
  "Z",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
];

function TvKeyButton({
  id,
  label,
  autoFocus,
  onPress,
}: {
  id: string;
  label: React.ReactNode;
  autoFocus?: boolean | undefined;
  onPress: () => void;
}) {
  const { ref, focusProps } = useTvFocusable<HTMLButtonElement>({
    id,
    group: "keyboard",
    autoFocus,
    onSelect: onPress,
  });

  return (
    <button ref={ref} type="button" className="tv-kbd-key" {...focusProps}>
      {label}
    </button>
  );
}

function TvSearchPage() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  const fetchTmdbList = useServerFn(getList);
  const fetchAnimeList = useServerFn(getAnimeList);

  const { data: tmdbData, isPending: tmdbPending } = useQuery({
    queryKey: ["tv-search-tmdb", debouncedQuery],
    queryFn: () =>
      fetchTmdbList({
        data: { mediaType: "movie", path: "/search/multi", query: debouncedQuery },
      }),
    enabled: debouncedQuery.length >= 2,
    staleTime: 5 * 60_000,
  });

  const { data: animeData, isPending: animePending } = useQuery({
    queryKey: ["tv-search-anime", debouncedQuery],
    queryFn: () =>
      fetchAnimeList({
        data: { kind: "discover", query: debouncedQuery, limit: 16 },
      }),
    enabled: debouncedQuery.length >= 2,
    staleTime: 5 * 60_000,
  });

  const movieSeriesCards = (tmdbData?.items ?? []).map(mediaItemToTvCard);
  const animeCards = (animeData?.items ?? []).map(animeItemToTvCard);
  const hasQuery = debouncedQuery.length >= 2;

  return (
    <div className="tv-search-page">
      <div className="tv-search-layout">
        <section className="tv-keyboard-panel" aria-label="On-Screen TV Keyboard">
          <div className="tv-search-input-box">
            {query ? (
              <span>{query}</span>
            ) : (
              <span className="tv-search-placeholder">Type with D-pad...</span>
            )}
            <Search style={{ width: 22, height: 22, color: "#eab308", flexShrink: 0 }} />
          </div>

          <div className="tv-kbd-grid">
            {KEYBOARD_CHARS.map((char, idx) => (
              <TvKeyButton
                key={char}
                id={`tv-kbd-${char}`}
                label={char}
                autoFocus={idx === 0}
                onPress={() => setQuery((prev) => prev + char.toLowerCase())}
              />
            ))}
          </div>

          <div className="tv-kbd-actions">
            <TvKeyButton
              id="tv-kbd-space"
              label={
                <span style={{ display: "inline-flex", alignItems: "center" }}>
                  <Space style={{ width: 18, height: 18, marginRight: 6 }} />
                  SPACE
                </span>
              }
              onPress={() => setQuery((prev) => (prev.endsWith(" ") || !prev ? prev : prev + " "))}
            />
            <TvKeyButton
              id="tv-kbd-backspace"
              label={<Delete style={{ width: 20, height: 20 }} />}
              onPress={() => setQuery((prev) => prev.slice(0, -1))}
            />
            <TvKeyButton
              id="tv-kbd-clear"
              label={<X style={{ width: 20, height: 20 }} />}
              onPress={() => setQuery("")}
            />
          </div>
        </section>

        <section className="tv-search-results">
          {!hasQuery ? (
            <div style={{ paddingTop: 24 }}>
              <h1 style={{ margin: "0 0 10px 0", fontSize: 34, fontWeight: 800 }}>
                Search Movies, Series &amp; Anime
              </h1>
              <p style={{ margin: 0, fontSize: 18, color: "#94a3b8" }}>
                Use the on-screen keyboard on the left with your TV remote D-pad and OK button.
                Results will appear here automatically.
              </p>
            </div>
          ) : (
            <div>
              <TvStaticRow
                rowId="tv-search-tmdb-row"
                title={`Movies & Series (${movieSeriesCards.length})`}
                items={movieSeriesCards}
                isPending={tmdbPending}
              />
              <TvStaticRow
                rowId="tv-search-anime-row"
                title={`Anime (${animeCards.length})`}
                items={animeCards}
                isPending={animePending}
              />
              {!tmdbPending &&
                !animePending &&
                movieSeriesCards.length === 0 &&
                animeCards.length === 0 && (
                  <div style={{ paddingTop: 24 }}>
                    <h2 style={{ margin: "0 0 8px 0", fontSize: 28 }}>
                      No results for &ldquo;{debouncedQuery}&rdquo;
                    </h2>
                    <p style={{ margin: 0, fontSize: 17, color: "#94a3b8" }}>
                      Try a shorter keyword or check the spelling.
                    </p>
                  </div>
                )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
