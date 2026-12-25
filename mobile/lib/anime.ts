const ANILIST_BASE = "https://graphql.anilist.co";
const YENIME_BASE = "https://api.yenime.net";

export type AnimeItem = {
  id: number;
  malId: number | null;
  aniId: number | null;
  title: string;
  japaneseTitle: string | null;
  overview: string;
  poster: string | null;
  banner: string | null;
  rating: number | null;
  episodes: number | null;
  status: string;
  mediaType: string;
  year: string;
};

export type AnimeAudioType = "sub" | "dub";

export type AnimeStreamServer = {
  id: string;
  name: string;
  embedUrl: string;
};

type AniListMedia = {
  id: number;
  idMal?: number | null;
  title?: { english?: string | null; romaji?: string | null; native?: string | null };
  description?: string | null;
  coverImage?: { extraLarge?: string | null; large?: string | null };
  bannerImage?: string | null;
  averageScore?: number | null;
  episodes?: number | null;
  status?: string | null;
  format?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null };
  genres?: string[];
  duration?: number | null;
  trailer?: { id?: string | null; site?: string | null } | null;
  studios?: { nodes?: { name: string }[] };
  streamingEpisodes?: { title?: string | null }[];
  characters?: {
    edges?: {
      role?: string | null;
      node?: {
        id: number;
        name?: { full?: string | null };
        image?: { large?: string | null };
      } | null;
      voiceActors?: { name?: { full?: string | null } }[];
    }[];
  };
};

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
      return "Finished Airing";
    case "RELEASING":
      return "Currently Airing";
    case "NOT_YET_RELEASED":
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
      return "TV";
    case "TV_SHORT":
      return "TV Short";
    case "MOVIE":
      return "Movie";
    case "SPECIAL":
      return "Special";
    case "OVA":
      return "OVA";
    case "ONA":
      return "ONA";
    default:
      return format || "Anime";
  }
}

function normalizeAniList(m: AniListMedia): AnimeItem {
  const title = m.title?.english || m.title?.romaji || m.title?.native || "Untitled Anime";
  const year = m.seasonYear ?? m.startDate?.year ?? null;
  return {
    id: m.id,
    malId: m.idMal ?? null,
    aniId: m.id,
    title,
    japaneseTitle: m.title?.native || m.title?.romaji || null,
    overview: stripHtml(m.description),
    poster: m.coverImage?.extraLarge || m.coverImage?.large || null,
    banner: m.bannerImage || m.coverImage?.extraLarge || null,
    rating: m.averageScore ? Math.round((m.averageScore / 10) * 10) / 10 : null,
    episodes: m.episodes ?? null,
    status: formatStatus(m.status),
    mediaType: formatMediaType(m.format),
    year: year ? String(year) : "",
  };
}

async function anilist<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(ANILIST_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`AniList request failed (${res.status})`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length || !json.data) {
    throw new Error(json.errors?.[0]?.message || "AniList query failed");
  }
  return json.data;
}

const ANILIST_FIELDS = `
  id
  idMal
  title { english romaji native }
  description(asHtml: false)
  coverImage { extraLarge large }
  bannerImage
  averageScore
  episodes
  status
  format
  seasonYear
  startDate { year }
`;

export async function fetchAnimeHome() {
  const query = `
    query {
      trending: Page(page: 1, perPage: 16) {
        media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${ANILIST_FIELDS} }
      }
      airing: Page(page: 1, perPage: 16) {
        media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { ${ANILIST_FIELDS} }
      }
      popular: Page(page: 1, perPage: 16) {
        media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) { ${ANILIST_FIELDS} }
      }
      topRated: Page(page: 1, perPage: 16) {
        media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${ANILIST_FIELDS} }
      }
      movies: Page(page: 1, perPage: 16) {
        media(type: ANIME, format: MOVIE, sort: POPULARITY_DESC, isAdult: false) { ${ANILIST_FIELDS} }
      }
    }
  `;

  type HomeRes = Record<
    "trending" | "airing" | "popular" | "topRated" | "movies",
    { media: AniListMedia[] }
  >;

  const data = await anilist<HomeRes>(query);
  return {
    trending: data.trending.media.map(normalizeAniList),
    airing: data.airing.media.map(normalizeAniList),
    popular: data.popular.media.map(normalizeAniList),
    topRated: data.topRated.media.map(normalizeAniList),
    movies: data.movies.media.map(normalizeAniList),
  };
}

export async function fetchAnimeBrowse(params: {
  page?: number;
  query?: string;
  genre?: string;
  sort?: "TRENDING_DESC" | "POPULARITY_DESC" | "SCORE_DESC";
}) {
  const { page = 1, query, genre, sort = "POPULARITY_DESC" } = params;
  const gql = `
    query ($page: Int, $search: String, $genre: String, $sort: [MediaSort]) {
      Page(page: $page, perPage: 24) {
        pageInfo { lastPage hasNextPage }
        media(type: ANIME, search: $search, genre: $genre, sort: $sort, isAdult: false) {
          ${ANILIST_FIELDS}
        }
      }
    }
  `;

  type BrowseRes = {
    Page: {
      pageInfo: { lastPage: number; hasNextPage: boolean };
      media: AniListMedia[];
    };
  };

  const data = await anilist<BrowseRes>(gql, {
    page,
    search: query?.trim() || undefined,
    genre: genre?.trim() || undefined,
    sort: [sort],
  });

  return {
    items: data.Page.media.map(normalizeAniList),
    hasNextPage: data.Page.pageInfo.hasNextPage,
    totalPages: data.Page.pageInfo.lastPage,
  };
}

export async function fetchAnimeDetail(id: number) {
  const gql = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${ANILIST_FIELDS}
        genres
        duration
        trailer { id site }
        studios(isMain: true) { nodes { name } }
        streamingEpisodes { title }
        characters(sort: ROLE, perPage: 12) {
          edges {
            role
            node { id name { full } image { large } }
            voiceActors(language: JAPANESE, sort: RELEVANCE) { name { full } }
          }
        }
      }
    }
  `;

  const data = await anilist<{ Media: AniListMedia }>(gql, { id });
  const media = data.Media;
  const base = normalizeAniList(media);

  const trailerUrl =
    media.trailer?.site === "youtube" && media.trailer.id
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
}

export async function fetchAnimeStream(params: {
  aniId?: number | null;
  malId?: number | null;
  episode?: number;
  audio?: AnimeAudioType;
}) {
  const { aniId, malId, episode = 1, audio = "sub" } = params;
  if (!aniId && !malId) {
    throw new Error("Either aniId or malId is required");
  }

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
    }).then((r) => (r.ok ? (r.json() as Promise<MegaplayRes>) : null)),
    malId
      ? fetch(`${YENIME_BASE}/anime?mal=${malId}&ep=${episode}`, {
          headers: { accept: "application/json" },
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

  return {
    servers,
    hasSub,
    hasDub,
    totalEpisodes,
    episodes,
  };
}
