const HOUR = 3600;
const DAY = 24 * HOUR;
const WIB_OFFSET_MS = 7 * HOUR * 1000;

// 4 gelombang update WIB/hari (maks 4 hit/hari, tangkap rilis sore & malam)
const LIVE_SLOTS_WIB = [
  [4, 30],
  [13, 0],
  [19, 30],
  [23, 0],
];
const DAILY_SLOT_WIB = [[4, 30]];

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

// Durasi TTL dalam DETIK, "live_slots" (4x/hari WIB), atau "daily_cutoff" (04:30 WIB).
export const CACHE_TTL_SECONDS_MAP = {
  // === ANIME LIVE (maks 4x/hari sesuai jam rilis simulcast WIB) ===
  "/api/v1/anime/home": "live_slots",
  "/api/v1/anime/ongoing/": "live_slots",
  "/api/v1/anime/detail/": "live_slots",
  "/api/v1/anime/episode/": "daily_cutoff",

  // === ANIME MUSIMAN / ARSIP (1 cour ~3 bulan -> maksimalkan cache) ===
  "/api/v1/anime/search/": 3 * DAY,
  "/api/v1/anime/schedule": 7 * DAY,
  "/api/v1/anime/complete/": 7 * DAY,
  "/api/v1/anime/genres/": 7 * DAY,
  "/api/v1/anime/list": 7 * DAY,
  "/api/v1/anime/genres": 14 * DAY,
  "/api/v1/anime/batch/": 14 * DAY,
  "/api/v1/anime/movie/": 14 * DAY,
  "/api/v1/anime/mirror": 14 * DAY,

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
  if (val === "live_slots") return secondsUntilNextCutoffWib(LIVE_SLOTS_WIB);
  if (val === "daily_cutoff") return secondsUntilNextCutoffWib(DAILY_SLOT_WIB);
  return val;
}

export function getMaxStaleSeconds(url) {
  return matchMap(url, SORTED_STALE_KEYS, MAX_STALE_SECONDS_MAP);
}
