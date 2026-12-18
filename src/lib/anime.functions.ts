import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const ANILIST_BASE = "https://graphql.anilist.co";
const MAL_BASE = "https://api.myanimelist.net/v2";
const YENIME_BASE = "https://api.yenime.net";

const CACHE_TTL_MS = 10 * 60_000;
const STREAM_CACHE_TTL_MS = 2 * 60_000;

const cache = new Map<string, { expires: number; value: unknown }>();

function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

function setCached(key: string, value: unknown, ttlMs = CACHE_TTL_MS): void {
  if (cache.size > 300) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { expires: Date.now() + ttlMs, value });
}

function stripHtml(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function formatStatus(status: string | null | undefined): string {
  switch (status) {
    case "FINISHED":
    case "finished_airing":
      return "Finished Airing";
    case "RELEASING":
    case "currently_airing":
      return "Currently Airing";
    case "NOT_YET_RELEASED":
    case "not_yet_aired":
      return "Not Yet Aired";
    case "CANCELLED":
      return "Cancelled";
    case "HIATUS":
      return "On Hiatus";
    default:
      return status || "";
  }
}

function formatMediaType(format: string | null | undefined): string {
  switch (format) {
    case "TV":
    case "tv":
      return "TV";
    case "TV_SHORT":
      return "TV Short";
    case "MOVIE":
    case "movie":
      return "Movie";
    case "SPECIAL":
    case "special":
      return "Special";
    case "OVA":
    case "ova":
      return "OVA";
    case "ONA":
    case "ona":
      return "ONA";
    case "MUSIC":
    case "music":
      return "Music";
    default:
      return format || "Anime";
  }
}

export type AnimeItem = {
  id: number; // Primary route id (AniList id when available, else MAL id)
  aniId: number | null;
  malId: number | null;
  title: string;
  titleJapanese: string;
  format: string;
  overview: string;
  poster: string | null;
  backdrop: string | null;
  rating: number;
  year: string;
  episodes: number | null;
  status: string;
};

type AniListMediaRaw = {
  id: number;
  idMal?: number | null;
  title?: {
    english?: string | null;
    romaji?: string | null;
    native?: string | null;
  };
  format?: string | null;
  episodes?: number | null;
  status?: string | null;
  duration?: number | null;
  averageScore?: number | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null };
  coverImage?: { extraLarge?: string | null; large?: string | null };
  bannerImage?: string | null;
  description?: string | null;
  genres?: string[];
  studios?: { nodes?: { name: string }[] };
  trailer?: { id?: string | null; site?: string | null } | null;
  nextAiringEpisode?: { episode?: number | null } | null;
  streamingEpisodes?: { title?: string | null; thumbnail?: string | null }[];
  characters?: {
    edges?: {
      role?: string | null;
      node?: {
        id: number;
        name?: { full?: string | null };
        image?: { large?: string | null };
      };
      voiceActors?: {
        id: number;
        name?: { full?: string | null };
      }[];
    }[];
  };
};

type MalNodeRaw = {
  id: number;
  title: string;
  main_picture?: { large?: string | null; medium?: string | null };
  alternative_titles?: { en?: string | null; ja?: string | null };
  start_date?: string | null;
  synopsis?: string | null;
  mean?: number | null;
  media_type?: string | null;
  status?: string | null;
  num_episodes?: number | null;
  start_season?: { year?: number | null; season?: string | null };
  genres?: { id: number; name: string }[];
  studios?: { id: number; name: string }[];
  average_episode_duration?: number | null;
};

function normalizeAniList(raw: AniListMediaRaw): AnimeItem {
  const poster = raw.coverImage?.extraLarge ?? raw.coverImage?.large ?? null;
  const backdrop = raw.bannerImage ?? poster;
  const yearNum = raw.seasonYear ?? raw.startDate?.year ?? null;
  const airedEpisodes =
    raw.episodes ??
    (raw.nextAiringEpisode?.episode ? Math.max(1, raw.nextAiringEpisode.episode - 1) : null);

  return {
    id: raw.id,
    aniId: raw.id,
    malId: raw.idMal ?? null,
    title: raw.title?.english || raw.title?.romaji || "Untitled",
    titleJapanese: raw.title?.native || raw.title?.romaji || "",
    format: formatMediaType(raw.format),
    overview: stripHtml(raw.description),
    poster,
    backdrop,
    rating: raw.averageScore ? Math.round((raw.averageScore / 10) * 10) / 10 : 0,
    year: yearNum ? String(yearNum) : "",
    episodes: airedEpisodes,
    status: formatStatus(raw.status),
  };
}

function normalizeMal(raw: MalNodeRaw): AnimeItem {
  const poster = raw.main_picture?.large ?? raw.main_picture?.medium ?? null;
  const year = raw.start_season?.year
    ? String(raw.start_season.year)
    : raw.start_date
      ? raw.start_date.slice(0, 4)
      : "";
  return {
    id: raw.id,
    aniId: null,
    malId: raw.id,
    title: raw.alternative_titles?.en || raw.title || "Untitled",
    titleJapanese: raw.alternative_titles?.ja || raw.title || "",
    format: formatMediaType(raw.media_type),
    overview: raw.synopsis || "",
    poster,
    backdrop: poster,
    rating: raw.mean ? Math.round(raw.mean * 10) / 10 : 0,
    year,
    episodes: raw.num_episodes && raw.num_episodes > 0 ? raw.num_episodes : null,
    status: formatStatus(raw.status),
  };
}

async function anilist<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const cacheKey = `anilist:${query}:${JSON.stringify(variables)}`;
  const cached = getCached<T>(cacheKey);
  if (cached !== undefined) return cached;

  const res = await fetch(ANILIST_BASE, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) throw new Error(`AniList request failed (${res.status})`);
  const json = (await res.json()) as { data?: T; errors?: { message?: string }[] };
  if (!json.data) {
    throw new Error(json.errors?.[0]?.message || "AniList returned empty data");
  }
  setCached(cacheKey, json.data);
  return json.data;
}

async function mal<T>(
  path: string,
  params: Record<string, string | number | undefined> = {},
): Promise<T | null> {
  const clientId = process.env["MAL_CLIENT_ID"];
  if (!clientId) return null;

  const url = new URL(MAL_BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const cacheKey = `mal:${url.toString()}`;
  const cached = getCached<T>(cacheKey);
  if (cached !== undefined) return cached;

  const res = await fetch(url.toString(), {
    headers: {
      "X-MAL-CLIENT-ID": clientId,
      accept: "application/json",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as T;
  setCached(cacheKey, data);
  return data;
}

const ANILIST_MEDIA_FRAGMENT = `
fragment AnimeFields on Media {
  id
  idMal
  title { english romaji native }
  format
  episodes
  status
  duration
  averageScore
  seasonYear
  startDate { year }
  coverImage { extraLarge large }
  bannerImage
  description(asHtml: false)
  nextAiringEpisode { episode }
}`;

const MAL_LIST_FIELDS =
  "id,title,main_picture,alternative_titles,start_date,synopsis,mean,media_type,status,num_episodes,start_season";

export const getAnimeHome = createServerFn({ method: "GET" }).handler(async () => {
  const query = `
    ${ANILIST_MEDIA_FRAGMENT}
    query {
      trending: Page(page: 1, perPage: 8) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ...AnimeFields }
      }
      airing: Page(page: 1, perPage: 18) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      top: Page(page: 1, perPage: 18) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ...AnimeFields }
      }
      popular: Page(page: 1, perPage: 18) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      action: Page(page: 1, perPage: 18) {
        media(type: ANIME, genre: "Action", sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      adventure: Page(page: 1, perPage: 18) {
        media(type: ANIME, genre: "Adventure", sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      fantasy: Page(page: 1, perPage: 18) {
        media(type: ANIME, genre: "Fantasy", sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      comedy: Page(page: 1, perPage: 18) {
        media(type: ANIME, genre: "Comedy", sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      drama: Page(page: 1, perPage: 18) {
        media(type: ANIME, genre: "Drama", sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      scifi: Page(page: 1, perPage: 18) {
        media(type: ANIME, genre: "Sci-Fi", sort: POPULARITY_DESC, isAdult: false) { ...AnimeFields }
      }
      movies: Page(page: 1, perPage: 18) {
        media(type: ANIME, format: MOVIE, sort: SCORE_DESC, isAdult: false) { ...AnimeFields }
      }
    }
  `;

  type HomeRes = Record<string, { media: AniListMediaRaw[] }>;
  const data = await anilist<HomeRes>(query);
  const mapList = (key: string) =>
    (data[key]?.media ?? []).map(normalizeAniList).filter((item) => item.poster);

  // If MAL_CLIENT_ID is configured, also enrich rankings with MAL API v2 where applicable.
  let malAiring: AnimeItem[] | null = null;
  if (process.env["MAL_CLIENT_ID"]) {
    const res = await mal<{ data: { node: MalNodeRaw }[] }>("/anime/ranking", {
      ranking_type: "airing",
      limit: 18,
      fields: MAL_LIST_FIELDS,
    });
    if (res?.data?.length) {
      malAiring = res.data.map((entry) => normalizeMal(entry.node)).filter((i) => i.poster);
    }
  }

  return {
    trending: (data["trending"]?.media ?? [])
      .map(normalizeAniList)
      .filter((item) => item.backdrop || item.poster),
    airing: malAiring ?? mapList("airing"),
    top: mapList("top"),
    popular: mapList("popular"),
    action: mapList("action"),
    adventure: mapList("adventure"),
    fantasy: mapList("fantasy"),
    comedy: mapList("comedy"),
    drama: mapList("drama"),
    scifi: mapList("scifi"),
    movies: mapList("movies"),
  };
});

const animeListSchema = z.object({
  kind: z.enum(["airing", "top", "popular", "movies", "discover"]).default("discover"),
  page: z.number().optional(),
  limit: z.number().optional(),
  genre: z.string().optional(),
  query: z.string().optional(),
});

export const getAnimeList = createServerFn({ method: "GET" })
  .validator((d: unknown) => animeListSchema.parse(d))
  .handler(async ({ data }) => {
    const { kind, page = 1, limit = 24, genre, query } = data;
    const trimmedQuery = query?.trim();
    const trimmedGenre = genre?.trim();

    // Use official MAL API v2 when MAL_CLIENT_ID is configured and no genre filter is active.
    if (process.env["MAL_CLIENT_ID"] && !trimmedGenre) {
      const offset = (page - 1) * limit;
      if (trimmedQuery) {
        const malSearch = await mal<{
          data: { node: MalNodeRaw }[];
          paging?: { next?: string };
        }>("/anime", {
          q: trimmedQuery,
          limit,
          offset,
          fields: MAL_LIST_FIELDS,
        });
        if (malSearch?.data) {
          return {
            items: malSearch.data.map((d) => normalizeMal(d.node)).filter((i) => i.poster),
            totalPages: malSearch.paging?.next ? page + 1 : page,
          };
        }
      } else if (kind !== "discover") {
        const rankingMap = {
          airing: "airing",
          top: "all",
          popular: "bypopularity",
          movies: "movie",
        } as const;
        const malRank = await mal<{
          data: { node: MalNodeRaw }[];
          paging?: { next?: string };
        }>("/anime/ranking", {
          ranking_type: rankingMap[kind],
          limit,
          offset,
          fields: MAL_LIST_FIELDS,
        });
        if (malRank?.data) {
          return {
            items: malRank.data.map((d) => normalizeMal(d.node)).filter((i) => i.poster),
            totalPages: malRank.paging?.next ? page + 1 : page,
          };
        }
      }
    }

    const gql = `
      ${ANILIST_MEDIA_FRAGMENT}
      query (
        $page: Int
        $perPage: Int
        $search: String
        $genre: String
        $status: MediaStatus
        $format: MediaFormat
        $sort: [MediaSort]
      ) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { lastPage hasNextPage }
          media(
            type: ANIME
            isAdult: false
            search: $search
            genre: $genre
            status: $status
            format: $format
            sort: $sort
          ) {
            ...AnimeFields
          }
        }
      }
    `;

    const sort = trimmedQuery
      ? ["SEARCH_MATCH", "POPULARITY_DESC"]
      : kind === "top" || kind === "movies"
        ? ["SCORE_DESC"]
        : ["POPULARITY_DESC"];

    const res = await anilist<{
      Page: {
        pageInfo: { lastPage?: number; hasNextPage?: boolean };
        media: AniListMediaRaw[];
      };
    }>(gql, {
      page,
      perPage: limit,
      search: trimmedQuery || undefined,
      genre: trimmedGenre || undefined,
      status: kind === "airing" ? "RELEASING" : undefined,
      format: kind === "movies" ? "MOVIE" : undefined,
      sort,
    });

    const items = (res.Page?.media ?? []).map(normalizeAniList).filter((item) => item.poster);
    const totalPages = Math.max(
      1,
      Math.min(
        res.Page?.pageInfo?.lastPage ?? (res.Page?.pageInfo?.hasNextPage ? page + 1 : page),
        500,
      ),
    );

    return { items, totalPages };
  });

export const getAnimeGenres = createServerFn({ method: "GET" }).handler(async () => {
  const res = await anilist<{ GenreCollection: string[] }>(`
    query {
      GenreCollection
    }
  `);
  return (res.GenreCollection ?? []).filter((g) => g !== "Hentai" && g !== "Ecchi");
});

export const getAnimeDetail = createServerFn({ method: "GET" })
  .validator((d: unknown) => z.object({ id: z.number() }).parse(d))
  .handler(async ({ data }) => {
    const detailQuery = `
      query ($id: Int, $idMal: Int) {
        Media(id: $id, idMal: $idMal, type: ANIME) {
          id
          idMal
          title { english romaji native }
          format
          episodes
          status
          duration
          averageScore
          seasonYear
          startDate { year }
          coverImage { extraLarge large }
          bannerImage
          description(asHtml: false)
          genres
          studios(isMain: true) { nodes { name } }
          trailer { id site }
          nextAiringEpisode { episode }
          streamingEpisodes { title thumbnail }
          characters(sort: [ROLE, FAVOURITES_DESC], perPage: 12) {
            edges {
              role
              node {
                id
                name { full }
                image { large }
              }
              voiceActors(language: JAPANESE, sort: [RELEVANCE]) {
                id
                name { full }
              }
            }
          }
        }
      }
    `;

    let media: AniListMediaRaw | null = null;
    try {
      const byAni = await anilist<{ Media: AniListMediaRaw }>(detailQuery, { id: data.id });
      media = byAni.Media;
    } catch {
      const byMal = await anilist<{ Media: AniListMediaRaw }>(detailQuery, { idMal: data.id });
      media = byMal.Media;
    }

    if (!media) throw new Error("Anime not found");

    // Optionally enrich with MAL API v2 if MAL_CLIENT_ID is configured.
    if (process.env["MAL_CLIENT_ID"] && media.idMal) {
      await mal<MalNodeRaw>(`/anime/${media.idMal}`, {
        fields: `${MAL_LIST_FIELDS},genres,studios,average_episode_duration`,
      });
    }

    const base = normalizeAniList(media);
    const trailerUrl =
      media.trailer?.site?.toLowerCase() === "youtube" && media.trailer.id
        ? `https://www.youtube.com/watch?v=${media.trailer.id}`
        : null;

    const characters = (media.characters?.edges ?? [])
      .filter((e) => e.node)
      .map((e) => ({
        id: e.node!.id,
        name: e.node!.name?.full || "Unknown",
        role: e.role || "",
        voiceActor: e.voiceActors?.[0]?.name?.full || "",
        photo: e.node!.image?.large ?? null,
      }));

    const episodeTitles = (media.streamingEpisodes ?? []).map((ep, idx) => {
      const rawTitle = ep.title ?? "";
      const cleaned = rawTitle.replace(/^Episode\s+\d+\s*[-:]\s*/i, "").trim();
      return {
        number: idx + 1,
        title: cleaned || `Episode ${idx + 1}`,
      };
    });

    return {
      ...base,
      genres: media.genres ?? [],
      studios: (media.studios?.nodes ?? []).map((s) => s.name),
      duration: media.duration ? `${media.duration} min` : null,
      trailerUrl,
      characters,
      episodeTitles,
    };
  });

export type AnimeAudioType = "sub" | "dub";

export type AnimeStreamServer = {
  id: string;
  name: string;
  embedUrl: string;
};

const streamSchema = z.object({
  aniId: z.number().nullable().optional(),
  malId: z.number().nullable().optional(),
  episode: z.number().min(1).default(1),
  audio: z.enum(["sub", "dub"]).default("sub"),
});

export const getAnimeStream = createServerFn({ method: "GET" })
  .validator((d: unknown) => streamSchema.parse(d))
  .handler(async ({ data }) => {
    const { aniId, malId, episode, audio } = data;
    if (!aniId && !malId) {
      throw new Error("Either aniId or malId is required");
    }

    const cacheKey = `yenime:${aniId ?? ""}:${malId ?? ""}:${episode}:${audio}`;
    const cached = getCached<{
      servers: AnimeStreamServer[];
      hasSub: boolean;
      hasDub: boolean;
      totalEpisodes: number | null;
      episodes: { number: number; title: string }[];
    }>(cacheKey);
    if (cached) return cached;

    type MegaplayRes = {
      embedUrl?: string;
      servers?: { id?: string; name?: string; embedUrl?: string }[];
    };

    type YenimeAnimeRes = {
      anikoto?: {
        hasSub?: boolean;
        hasDub?: boolean;
        totalEpisodes?: number | null;
      };
      episodes?: { number: number; title?: string }[];
      firstEpisodeSources?: {
        types?: {
          type: string;
          servers?: { name?: string; serverId?: string; embedUrl?: string }[];
        }[];
      };
    };

    const megaplayQuery = aniId
      ? `ani=${aniId}&ep=${episode}&type=${audio}&server=luffy`
      : `mal=${malId}&ep=${episode}&type=${audio}&server=luffy`;

    const [megaplayResult, animeResult] = await Promise.allSettled([
      fetch(`${YENIME_BASE}/megaplay?${megaplayQuery}`, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(10_000),
      }).then((r) => (r.ok ? (r.json() as Promise<MegaplayRes>) : null)),
      malId
        ? fetch(`${YENIME_BASE}/anime?mal=${malId}&ep=${episode}`, {
            headers: { accept: "application/json" },
            signal: AbortSignal.timeout(10_000),
          }).then((r) => (r.ok ? (r.json() as Promise<YenimeAnimeRes>) : null))
        : Promise.resolve(null),
    ]);

    const servers: AnimeStreamServer[] = [];
    const seenUrls = new Set<string>();
    const pushServer = (id: string, name: string, embedUrl?: string) => {
      if (!embedUrl || seenUrls.has(embedUrl)) return;
      seenUrls.add(embedUrl);
      servers.push({ id, name, embedUrl });
    };

    if (megaplayResult.status === "fulfilled" && megaplayResult.value) {
      const mp = megaplayResult.value;
      if (mp.servers?.length) {
        for (const s of mp.servers) {
          pushServer(`megaplay-${s.id ?? "luffy"}`, `MegaPlay (${s.name ?? "Luffy"})`, s.embedUrl);
        }
      }
      pushServer("megaplay-primary", "MegaPlay", mp.embedUrl);
    }

    let hasSub = true;
    let hasDub = true;
    let totalEpisodes: number | null = null;
    let episodes: { number: number; title: string }[] = [];

    if (animeResult.status === "fulfilled" && animeResult.value) {
      const ar = animeResult.value;
      if (typeof ar.anikoto?.hasSub === "boolean") hasSub = ar.anikoto.hasSub;
      if (typeof ar.anikoto?.hasDub === "boolean") hasDub = ar.anikoto.hasDub;
      if (typeof ar.anikoto?.totalEpisodes === "number") {
        totalEpisodes = ar.anikoto.totalEpisodes;
      }
      if (ar.episodes?.length) {
        episodes = ar.episodes.map((ep) => ({
          number: ep.number,
          title: ep.title || `Episode ${ep.number}`,
        }));
      }
      const matchingType = ar.firstEpisodeSources?.types?.find((t) => t.type === audio);
      for (const s of matchingType?.servers ?? []) {
        pushServer(
          `yenime-${s.serverId ?? s.name ?? servers.length}`,
          s.name || "Mirror",
          s.embedUrl,
        );
      }
    }

    const result = {
      servers,
      hasSub,
      hasDub,
      totalEpisodes,
      episodes,
    };
    if (servers.length > 0) {
      setCached(cacheKey, result, STREAM_CACHE_TTL_MS);
    }
    return result;
  });
