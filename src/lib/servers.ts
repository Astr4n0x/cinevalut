export type MediaKind = "movie" | "tv";

export interface EmbedParams {
  mediaType: MediaKind;
  id: string;
  season?: number;
  episode?: number;
}

export interface EmbedServer {
  id: string;
  name: string;
  host: string;
  description: string;
  buildUrl: (params: EmbedParams) => string;
}

const PRIMARY_SERVER: EmbedServer = {
  id: "vidcore",
  name: "VidCore",
  host: "vidcore.org",
  description: "Fast adaptive streaming",
  buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
    mediaType === "tv"
      ? `https://vidcore.org/embed/tv/${id}/${season}/${episode}`
      : `https://vidcore.org/embed/movie/${id}`,
};

export const EMBED_SERVERS: readonly [EmbedServer, ...EmbedServer[]] = [
  PRIMARY_SERVER,
  {
    id: "vidnest",
    name: "VidNest",
    host: "vidnest.fun",
    description: "Multi-source aggregator",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://vidnest.fun/tv/${id}/${season}/${episode}`
        : `https://vidnest.fun/movie/${id}`,
  },
  {
    id: "videasy",
    name: "Videasy",
    host: "videasy.xyz",
    description: "4K & subtitle support",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://videasy.xyz/embed/tv/${id}/${season}/${episode}`
        : `https://videasy.xyz/embed/movie/${id}`,
  },
  {
    id: "vidfast",
    name: "VidFast",
    host: "vidfast.vc",
    description: "Low-latency edge CDN",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://vidfast.vc/tv/${id}/${season}/${episode}`
        : `https://vidfast.vc/movie/${id}`,
  },
  {
    id: "2embed",
    name: "2Embed",
    host: "2embed.cc",
    description: "Mirror backup server",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`
        : `https://www.2embed.cc/embed/${id}`,
  },
  {
    id: "screenscape",
    name: "ScreenScape",
    host: "web.screenscape.fun",
    description: "Multi-provider ad-free embed",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://web.screenscape.fun/embed?tmdb=${id}&type=tv&season=${season}&episode=${episode}`
        : `https://web.screenscape.fun/embed?tmdb=${id}&type=movie`,
  },
  {
    id: "autoembed",
    name: "AutoEmbed",
    host: "autoembed.sbs",
    description: "Pro multi-source player",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://autoembed.sbs/embed/tv/${id}/${season}/${episode}`
        : `https://autoembed.sbs/embed/movie/${id}`,
  },
  {
    id: "cinevo",
    name: "Cinevo",
    host: "embed.cinevo.us",
    description: "Fast TMDB stream mirror",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://embed.cinevo.us/tv/${id}/${season}/${episode}`
        : `https://embed.cinevo.us/movie/${id}`,
  },
  {
    id: "bingeapi",
    name: "BingeAPI",
    host: "bingeapi.st",
    description: "Auto-failover 4K embed",
    buildUrl: ({ mediaType, id, season = 1, episode = 1 }) =>
      mediaType === "tv"
        ? `https://bingeapi.st/embed/tv/${id}/${season}/${episode}`
        : `https://bingeapi.st/embed/movie/${id}`,
  },
];

export function buildDownloadUrl({ mediaType, id, season = 1, episode = 1 }: EmbedParams): string {
  return mediaType === "tv"
    ? `https://vidvault.to/tv/${id}/${season}/${episode}`
    : `https://vidvault.to/movie/${id}`;
}

export const DEFAULT_SERVER_ID = PRIMARY_SERVER.id;
export const SERVER_STORAGE_KEY = "cinevault.preferredServer";

export function isValidServerId(serverId: string): boolean {
  return EMBED_SERVERS.some((s) => s.id === serverId);
}

export function getEmbedServer(serverId: string): EmbedServer {
  return EMBED_SERVERS.find((s) => s.id === serverId) ?? PRIMARY_SERVER;
}

export function withAutoplayParam(url: string): string {
  if (!url) return url;
  if (/[?&]autoplay=/i.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}autoplay=1`;
}
