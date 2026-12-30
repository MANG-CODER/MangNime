export const NARZ_API_BASE = (
  process.env.NEXT_PUBLIC_NARZ_API_URL || "https://api.mangnime.my.id"
)
  .trim()
  .replace(/\/+$/, "");

export const NARZ_ANIME_BASE = `${NARZ_API_BASE}/api/v1/anime`;
export const NARZ_COMIC_BASE = `${NARZ_API_BASE}/api/v1/comic`;
export const NARZ_MOVIE_BASE = `${NARZ_API_BASE}/api/v1/movie`;

export const ANIME_PROVIDER = (
  process.env.NEXT_PUBLIC_ANIME_PROVIDER || "auto"
)
  .trim()
  .toLowerCase(); // "auto" (Narz utama + fallback Sanka) | "narz" | "sanka"
export const SANKA_ANIME_BASE = "https://www.sankavollerei.web.id/anime";
