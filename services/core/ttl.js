const MINUTE = 60;
const HOUR = 3600;
const DAY = 24 * HOUR;
const WIB_OFFSET_MS = 7 * HOUR * 1000;

// 10 gelombang update WIB/hari (jeda 1,5–2 jam saat prime time, maks 10 hit/hari ke Narz)
const LIVE_SLOTS_WIB = [
  [1, 0],
  [4, 30],
  [9, 0],
  [12, 0],
  [14, 30],
  [16, 30],
  [18, 30],
  [20, 0],
  [21, 30],
  [23, 0],
];

function secondsUntilNextCutoffWib(slots = LIVE_SLOTS_WIB) {
  const now = Date.now();
  const wib = new Date(now + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = wib.getUTCMonth();
  const d = wib.getUTCDate();

  for (const [hour, minute] of slots) {
    const targetUtc = Date.UTC(y, m, d, hour, minute, 0, 0) - WIB_OFFSET_MS;
    if (targetUtc > now) {
      return Math.max(60, Math.ceil((targetUtc - now) / 1000));
    }
  }

  const [firstH, firstM] = slots[0];
  const tomorrowUtc =
    Date.UTC(y, m, d + 1, firstH, firstM, 0, 0) - WIB_OFFSET_MS;
  return Math.max(60, Math.ceil((tomorrowUtc - now) / 1000));
}

// Durasi TTL dalam DETIK atau mode dinamis (sinkron dengan Cloudflare Worker v6).
export const CACHE_TTL_SECONDS_MAP = {
  // === ANIME LIVE (Narz & Sanka) ===
  "/api/v1/anime/home": "live_slots",
  "/api/v1/anime/ongoing/": "live_slots",
  "/api/v1/anime/detail/": "anime_detail",
  "/api/v1/anime/episode/": "anime_episode",
  "/anime/home": "live_slots",
  "/anime/ongoing-anime": "live_slots",
  "/anime/anime/": "anime_detail",
  "/anime/episode/": "anime_episode",

  // === ANIME MUSIMAN / ARSIP (maksimalkan cache sesuai siklus cour) ===
  "/api/v1/anime/search/": 3 * DAY,
  "/api/v1/anime/schedule": 7 * DAY,
  "/api/v1/anime/complete/": 7 * DAY,
  "/api/v1/anime/genres/": 7 * DAY,
  "/api/v1/anime/list": 7 * DAY,
  "/api/v1/anime/genres": 14 * DAY,
  "/api/v1/anime/batch/": 14 * DAY,
  "/api/v1/anime/movie/": 14 * DAY,
  "/api/v1/anime/mirror": 14 * DAY,
  "/anime/search/": 3 * DAY,
  "/anime/schedule": 7 * DAY,
  "/anime/complete-anime": 7 * DAY,
  "/anime/genre/": 7 * DAY,
  "/anime/unlimited": 7 * DAY,
  "/anime/genre": 14 * DAY,
  "/anime/batch/": 14 * DAY,
  "/anime/server/": 14 * DAY,

  // === KOMIK (dibatasi expiry signed image proxy 24 jam milik Narz) ===
  "/api/v1/comic/genres": 14 * DAY,
  "/api/v1/comic/formats": 14 * DAY,
  "/api/v1/comic/list?isUpdate=1": "live_slots",
  "/api/v1/comic/chapters/": 6 * HOUR,
  "/api/v1/comic/comics/": 8 * HOUR,
  "/api/v1/comic/list": 8 * HOUR,
  "/api/v1/comic/top": 8 * HOUR,
  "/api/v1/comic/search": 8 * HOUR,
  "/api/v1/comic/recommendations": 8 * HOUR,

  // === MOVIE & DEFAULT ===
  "/api/v1/movie/home": 12 * HOUR,
  "/api/v1/movie/search": 12 * HOUR,
  "/api/v1/movie/genres": 14 * DAY,
  "/api/v1/movie/": 7 * DAY,
  "/api/v1/search": 6 * HOUR,
  default: 8 * HOUR,
};

// Batas maksimum umur data stale (hanya dipakai saat jaringan/upstream error).
export const MAX_STALE_SECONDS_MAP = {
  "/api/v1/anime/home": 12 * HOUR,
  "/api/v1/anime/ongoing/": 12 * HOUR,
  "/api/v1/anime/detail/": 12 * HOUR,
  "/api/v1/anime/episode/": 24 * HOUR,
  "/anime/home": 12 * HOUR,
  "/anime/ongoing-anime": 12 * HOUR,
  "/anime/anime/": 12 * HOUR,
  "/anime/episode/": 24 * HOUR,
  "/anime/complete-anime": 7 * DAY,
  "/anime/schedule": 7 * DAY,
  "/anime/genre/": 7 * DAY,
  "/anime/unlimited": 7 * DAY,
  "/anime/search/": 7 * DAY,
  "/anime/genre": 30 * DAY,
  "/anime/batch/": 30 * DAY,
  "/anime/server/": 30 * DAY,
  "/api/v1/comic/chapters/": 12 * HOUR,
  "/api/v1/comic/comics/": 14 * HOUR,
  "/api/v1/comic/list": 14 * HOUR,
  "/api/v1/comic/top": 14 * HOUR,
  "/api/v1/comic/search": 14 * HOUR,
  "/api/v1/comic/recommendations": 14 * HOUR,
  "/api/v1/search": 14 * HOUR,
  "/api/v1/anime/batch/": 30 * DAY,
  "/api/v1/anime/movie/": 30 * DAY,
  "/api/v1/anime/genres": 30 * DAY,
  "/api/v1/comic/genres": 30 * DAY,
  "/api/v1/comic/formats": 30 * DAY,
  default: 7 * DAY,
};

const SORTED_TTL_KEYS = Object.keys(CACHE_TTL_SECONDS_MAP)
  .filter((k) => k !== "default")
  .sort((a, b) => b.length - a.length);

const SORTED_STALE_KEYS = Object.keys(MAX_STALE_SECONDS_MAP)
  .filter((k) => k !== "default")
  .sort((a, b) => b.length - a.length);

function matchMap(url, sortedKeys, map) {
  try {
    const parsed = new URL(url, "http://localhost");
    const fullPath = `${parsed.pathname}${parsed.search}`;
    const matched = sortedKeys.find((k) => fullPath.includes(k));
    return matched ? map[matched] : map.default;
  } catch {
    return map.default;
  }
}

export function getTTLSeconds(url) {
  const val = matchMap(url, SORTED_TTL_KEYS, CACHE_TTL_SECONDS_MAP);
  const untilSlot = secondsUntilNextCutoffWib(LIVE_SLOTS_WIB);
  if (val === "live_slots") return untilSlot;
  if (val === "anime_detail") return untilSlot;
  if (val === "anime_episode") return Math.min(untilSlot, 30 * MINUTE);
  return val;
}

// Smart TTL berbasis isi respons: anime Completed & episode lama otomatis di-cache 7 hari,
// sementara anime Ongoing (maks 20m) & episode terbaru (maks 30m) tetap segar dan ikut reset slot.
export function getResponseTTLSeconds(url, payload) {
  const val = matchMap(url, SORTED_TTL_KEYS, CACHE_TTL_SECONDS_MAP);
  const d = payload?.data;

  if (val === "anime_detail" && d && typeof d === "object") {
    const status = String(d.status || "").toLowerCase();
    if (/complete|tamat|finished/.test(status)) return 7 * DAY;
  }

  if (val === "anime_episode" && d && typeof d === "object") {
    const nextEp = d.nextEpisode ?? d.next_episode;
    const hasNext = d.hasNextEpisode ?? d.has_next_episode;
    const hasNextSlug =
      typeof nextEp === "string"
        ? nextEp.trim().length > 0
        : Boolean(nextEp?.slug || nextEp?.episodeId);
    if (hasNext && hasNextSlug) return 7 * DAY;
  }

  return getTTLSeconds(url);
}

export function getMaxStaleSeconds(url) {
  return matchMap(url, SORTED_STALE_KEYS, MAX_STALE_SECONDS_MAP);
}