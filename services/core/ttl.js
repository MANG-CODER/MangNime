const HOUR = 3600;
const DAY = 24 * HOUR;
const WIB_OFFSET_MS = 7 * HOUR * 1000;

// Hitung sisa detik menuju cut-off harian 04:30 WIB (usai batch update 01:00-04:00 WIB)
function secondsUntilDailyCutoffWib(hour = 4, minute = 30) {
  const now = Date.now();
  const wib = new Date(now + WIB_OFFSET_MS);
  let targetUtc =
    Date.UTC(
      wib.getUTCFullYear(),
      wib.getUTCMonth(),
      wib.getUTCDate(),
      hour,
      minute,
      0,
      0,
    ) - WIB_OFFSET_MS;

  if (targetUtc <= now) {
    targetUtc += DAY * 1000;
  }

  return Math.max(60, Math.ceil((targetUtc - now) / 1000));
}

// Durasi TTL dalam DETIK atau "daily_cutoff" (expire otomatis setiap 04:30 WIB).
// Dipakai clientFetcher dan KomikProvider.
export const CACHE_TTL_SECONDS_MAP = {
  // === ANIME (batch harian 01:00-04:00 WIB & siklus cour 3 bulan) ===
  "/api/v1/anime/home": "daily_cutoff",
  "/api/v1/anime/ongoing/": "daily_cutoff",
  "/api/v1/anime/detail/": "daily_cutoff",
  "/api/v1/anime/episode/": "daily_cutoff",
  "/api/v1/anime/search/": DAY,
  "/api/v1/anime/schedule": 3 * DAY,
  "/api/v1/anime/complete/": 3 * DAY,
  "/api/v1/anime/genres/": 3 * DAY,
  "/api/v1/anime/genres": 7 * DAY,
  "/api/v1/anime/batch/": 7 * DAY,
  "/api/v1/anime/mirror": 7 * DAY,

  // === KOMIK (endpoint bergambar dibatasi expiry signed image proxy 24 jam milik Narz) ===
  "/api/v1/comic/genres": 14 * DAY,
  "/api/v1/comic/formats": 14 * DAY,
  "/api/v1/comic/chapters/": 6 * HOUR,
  "/api/v1/comic/comics/": 8 * HOUR,
  "/api/v1/comic/list": 8 * HOUR,
  "/api/v1/comic/top": 8 * HOUR,
  "/api/v1/comic/search": 8 * HOUR,
  "/api/v1/comic/recommendations": 8 * HOUR,

  // === MOVIE & DEFAULT ===
  "/api/v1/movie/home": 12 * HOUR,
  "/api/v1/movie/search": 12 * HOUR,
  "/api/v1/movie/genres": 7 * DAY,
  "/api/v1/movie/": 3 * DAY,
  "/api/v1/search": 6 * HOUR,
  default: 8 * HOUR,
};

// Batas maksimum umur data stale (hanya dipakai saat jaringan/upstream error).
// Endpoint komik dijaga jauh di bawah 24 jam agar signed proxy URL tidak 403.
export const MAX_STALE_SECONDS_MAP = {
  "/api/v1/comic/chapters/": 12 * HOUR,
  "/api/v1/comic/comics/": 14 * HOUR,
  "/api/v1/comic/list": 14 * HOUR,
  "/api/v1/comic/top": 14 * HOUR,
  "/api/v1/comic/search": 14 * HOUR,
  "/api/v1/comic/recommendations": 14 * HOUR,
  "/api/v1/search": 14 * HOUR,
  "/api/v1/anime/batch/": 30 * DAY,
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
  return val === "daily_cutoff" ? secondsUntilDailyCutoffWib(4, 30) : val;
}

export function getMaxStaleSeconds(url) {
  return matchMap(url, SORTED_STALE_KEYS, MAX_STALE_SECONDS_MAP);
}
