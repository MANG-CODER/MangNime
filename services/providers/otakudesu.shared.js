// Provider Anime ("auto": Narz utama + auto-failover Sanka | "narz" | "sanka").
import {
  ANIME_PROVIDER,
  NARZ_ANIME_BASE,
  SANKA_ANIME_BASE,
} from "../core/narzConfig";

const NARZ_ENDPOINTS = {
  HOME: "/home",
  ONGOING: "/ongoing/",
  COMPLETE: "/complete/",
  SEARCH: "/search/",
  DETAIL: "/detail/",
  BATCH: "/batch/",
  GENRES: "/genres",
  SCHEDULE: "/schedule",
  EPISODE: "/episode/",
  MOVIE: "/movie/",
  MIRROR: "/mirror",
};

const SANKA_ENDPOINTS = {
  HOME: "/home",
  ONGOING: "/ongoing-anime",
  COMPLETE: "/complete-anime",
  SEARCH: "/search/",
  DETAIL: "/anime/",
  BATCH: "/batch/",
  GENRES: "/genre",
  SCHEDULE: "/schedule",
  EPISODE: "/episode/",
  SERVER: "/server/",
};

export const OTAKUDESU_ENDPOINTS =
  ANIME_PROVIDER === "sanka" ? SANKA_ENDPOINTS : NARZ_ENDPOINTS;

// ---------- Auto-Failover & Circuit Breaker (5 menit di browser) ----------

const NARZ_DOWN_UNTIL_KEY = "ms:narz_anime_down_until";
const NARZ_COOLDOWN_MS = 5 * 60_000;
let narzDownUntilMem = 0;

function getNarzDownUntil() {
  if (typeof window === "undefined") return 0;
  if (narzDownUntilMem > 0) return narzDownUntilMem;
  try {
    const raw = window.sessionStorage.getItem(NARZ_DOWN_UNTIL_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    // fallback ke variabel modul
    return narzDownUntilMem;
  }
}

function isNarzInCooldown() {
  if (typeof window === "undefined") return false;
  return Date.now() < getNarzDownUntil();
}

function markNarzDown(durationMs = NARZ_COOLDOWN_MS) {
  if (typeof window === "undefined") return;
  const until = Date.now() + durationMs;
  try {
    window.sessionStorage.setItem(NARZ_DOWN_UNTIL_KEY, String(until));
    narzDownUntilMem = 0;
  } catch {
    // cukup pakai variabel modul
    narzDownUntilMem = Math.max(narzDownUntilMem, until);
  }
}

function clearNarzDown() {
  if (typeof window === "undefined") return;
  narzDownUntilMem = 0;
  try {
    if (window.sessionStorage.getItem(NARZ_DOWN_UNTIL_KEY) != null) {
      window.sessionStorage.removeItem(NARZ_DOWN_UNTIL_KEY);
    }
  } catch {
    // abaikan
  }
}

export function shouldFallbackToSanka(err) {
  if (!err) return false;
  if (err?.status === 404 || err?.status === 429 || err?.rateLimited) {
    return false;
  }
  return (
    err?.status >= 500 ||
    err?.status === 403 ||
    Boolean(err?.emptyUpstream) ||
    err?.name === "AbortError" ||
    !err?.status
  );
}

async function runWithAnimeFailover(narzTask, sankaTask, { isEmpty } = {}) {
  if (ANIME_PROVIDER === "sanka") return sankaTask();
  if (ANIME_PROVIDER === "narz") return narzTask();

  if (isNarzInCooldown()) return sankaTask();

  try {
    const result = await narzTask();
    if (isEmpty && isEmpty(result)) {
      markNarzDown();
      return sankaTask();
    }
    clearNarzDown();
    return result;
  } catch (err) {
    if (shouldFallbackToSanka(err)) {
      markNarzDown();
      return sankaTask();
    }
    throw err;
  }
}

function cleanSlug(val) {
  if (!val || typeof val !== "string") return "";
  if (
    val.includes("://") ||
    val.startsWith("https:/") ||
    val.startsWith("http:/")
  ) {
    const parts = val.split("/").filter(Boolean);
    return parts[parts.length - 1] || "";
  }
  return val.replace(/^\/+|\/+$/g, "");
}

function cleanEpisodeNumber(val) {
  if (val == null || val === "") return "";
  return String(val)
    .replace(/^episode\s+/i, "")
    .trim();
}

// ---------- Auto-Sync: simpan episode terakhir dari Card untuk sinkronisasi Detail ----------

const KNOWN_EP_KEY = "ms:known_ep";
const KNOWN_EP_MAX = 150;
let knownEpMap = null;
let knownEpTimer = null;

function loadKnownEpMap() {
  if (knownEpMap) return knownEpMap;
  knownEpMap = new Map();
  if (typeof window === "undefined") return knownEpMap;
  try {
    const raw = localStorage.getItem(KNOWN_EP_KEY);
    if (raw) {
      const entries = JSON.parse(raw);
      if (Array.isArray(entries)) {
        for (const [k, v] of entries) {
          if (k && typeof v === "number" && v > 0) knownEpMap.set(k, v);
        }
      }
    }
  } catch {
    // abaikan
  }
  return knownEpMap;
}

function flushKnownEpMap() {
  if (knownEpTimer || typeof window === "undefined") return;
  knownEpTimer = setTimeout(() => {
    knownEpTimer = null;
    try {
      localStorage.setItem(KNOWN_EP_KEY, JSON.stringify([...knownEpMap]));
    } catch {
      // abaikan
    }
  }, 300);
}

function extractNumericEpisode(val) {
  const m = String(val || "").match(/(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function rememberKnownEpisode(slug, epVal) {
  if (!slug || typeof window === "undefined") return;
  const n = extractNumericEpisode(epVal);
  if (n <= 0) return;
  const map = loadKnownEpMap();
  const prev = map.get(slug) || 0;
  if (n <= prev) return;
  map.delete(slug);
  map.set(slug, n);
  while (map.size > KNOWN_EP_MAX) map.delete(map.keys().next().value);
  flushKnownEpMap();
}

function getKnownEpisode(slug) {
  if (!slug || typeof window === "undefined") return 0;
  return loadKnownEpMap().get(slug) || 0;
}

function getDetailMaxEpisode(payload) {
  const d = payload?.data;
  const list = Array.isArray(d?.episode_lists)
    ? d.episode_lists
    : Array.isArray(d?.episodeList)
      ? d.episodeList
      : [];
  let max = 0;
  for (const ep of list) {
    const direct = Number(ep?.episode_number ?? ep?.eps);
    let n = Number.isFinite(direct) && direct > 0 ? direct : 0;
    if (!n) {
      const m = String(ep?.episode || ep?.title || "").match(
        /episode\s+(\d+(?:\.\d+)?)/i,
      );
      if (m) n = Number(m[1]) || 0;
    }
    if (n > max) max = n;
  }
  return max || list.length;
}

function extractHost(urlStr, fallback = "otakudesu.show") {
  try {
    return new URL(urlStr).hostname.toLowerCase();
  } catch {
    return fallback;
  }
}

function normalizeGenres(list) {
  if (!Array.isArray(list)) return [];
  return list.map((g) => {
    const slug = g.slug || g.genreId || "";
    const title = g.name || g.title || "Unknown";
    return {
      ...g,
      title,
      name: title,
      genreId: slug,
      slug,
    };
  });
}

function normalizeMirrorQualities(mirrors, otakudesuUrl) {
  if (!Array.isArray(mirrors) || mirrors.length === 0) return [];
  const host = extractHost(otakudesuUrl, "otakudesu.show");
  const byQuality = new Map();

  for (const m of mirrors) {
    const directUrl =
      typeof m.url === "string" && m.url.startsWith("http")
        ? m.url
        : typeof m.content === "string" && m.content.startsWith("http")
          ? m.content
          : null;

    const serverId = directUrl
      ? directUrl
      : typeof m.content === "string" && m.content.trim()
        ? `${host}|${m.content.trim()}`
        : null;

    if (!serverId) continue;

    const qual = String(m.quality || "HD").trim();
    const providerName = String(m.provider || "Server").trim();

    if (!byQuality.has(qual)) byQuality.set(qual, []);
    const list = byQuality.get(qual);
    if (!list.some((item) => item.serverId === serverId)) {
      list.push({
        title: providerName,
        label: `${providerName} (${qual})`,
        serverId,
      });
    }
  }

  return Array.from(byQuality.entries())
    .sort((a, b) => (parseInt(b[0], 10) || 0) - (parseInt(a[0], 10) || 0))
    .map(([title, serverList]) => ({ title, serverList }));
}

function normalizeBatchLink(l) {
  if (!l || typeof l !== "object") return null;
  const url = l.url || l.href || l.link || "";
  if (!url) return null;
  return {
    title: l.title || l.provider || l.host || l.server || "Download",
    url,
  };
}

function normalizeBatchQuality(q) {
  const rawUrls = Array.isArray(q?.urls)
    ? q.urls
    : Array.isArray(q?.links)
      ? q.links
      : Array.isArray(q?.servers)
        ? q.servers
        : [];

  return {
    title: q?.title || q?.resolution || q?.quality || "HD",
    size: q?.size || q?.file_size || "",
    urls: rawUrls.map(normalizeBatchLink).filter(Boolean),
  };
}

function normalizeBatchDownloads(raw) {
  const dl =
    raw?.downloadUrl || raw?.download_urls || raw?.downloads || raw?.links;
  if (!dl) return { formats: [] };

  if (Array.isArray(dl.formats)) {
    return {
      formats: dl.formats
        .map((f) => ({
          title: f?.title || f?.format || "Batch Download",
          qualities: (Array.isArray(f?.qualities) ? f.qualities : [])
            .map(normalizeBatchQuality)
            .filter((q) => q.urls.length > 0),
        }))
        .filter((f) => f.qualities.length > 0),
    };
  }

  if (Array.isArray(dl) && dl.length > 0) {
    if (Array.isArray(dl[0]?.qualities)) {
      return {
        formats: dl
          .map((f) => ({
            title: f?.title || f?.format || "Batch Download",
            qualities: f.qualities
              .map(normalizeBatchQuality)
              .filter((q) => q.urls.length > 0),
          }))
          .filter((f) => f.qualities.length > 0),
      };
    }

    if (
      Array.isArray(dl[0]?.urls) ||
      Array.isArray(dl[0]?.links) ||
      Array.isArray(dl[0]?.servers)
    ) {
      const qualities = dl
        .map(normalizeBatchQuality)
        .filter((q) => q.urls.length > 0);
      return {
        formats: qualities.length
          ? [{ title: "Batch Download", qualities }]
          : [],
      };
    }

    const byFormat = new Map();
    for (const item of dl) {
      const link = normalizeBatchLink(item);
      if (!link) continue;
      const fmt = String(item.format || "Batch Download").toUpperCase();
      const qual = String(item.quality || item.resolution || "HD");
      const size = item.size || item.file_size || "";
      if (!byFormat.has(fmt)) byFormat.set(fmt, new Map());
      const qMap = byFormat.get(fmt);
      if (!qMap.has(qual)) qMap.set(qual, { title: qual, size, urls: [] });
      qMap.get(qual).urls.push(link);
    }
    return {
      formats: Array.from(byFormat.entries()).map(([title, qMap]) => ({
        title,
        qualities: Array.from(qMap.values()),
      })),
    };
  }

  if (typeof dl === "object") {
    const entries = Object.entries(dl).filter(
      ([, v]) => Array.isArray(v) && v.length > 0,
    );
    if (entries.length === 0) return { formats: [] };

    const firstVal = entries[0][1][0];
    const isQualityGroups =
      Array.isArray(firstVal?.urls) ||
      Array.isArray(firstVal?.links) ||
      Array.isArray(firstVal?.servers);

    if (isQualityGroups) {
      return {
        formats: entries
          .map(([fmtKey, list]) => ({
            title: fmtKey.toUpperCase(),
            qualities: list
              .map(normalizeBatchQuality)
              .filter((q) => q.urls.length > 0),
          }))
          .filter((f) => f.qualities.length > 0),
      };
    }

    const qualities = entries
      .map(([qualKey, links]) => ({
        title: qualKey,
        size: "",
        urls: links.map(normalizeBatchLink).filter(Boolean),
      }))
      .filter((q) => q.urls.length > 0);

    return {
      formats: qualities.length ? [{ title: "Batch Download", qualities }] : [],
    };
  }

  return { formats: [] };
}

function normalizeBatch(raw, fallbackSlug = "") {
  if (!raw) return null;
  const fallbackTitle = cleanSlug(fallbackSlug)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

  return {
    ...raw,
    title:
      raw.title ||
      raw.batch ||
      raw.anime_name ||
      raw.anime?.title ||
      fallbackTitle ||
      "Download Batch",
    animeId: cleanSlug(
      raw.animeId || raw.anime_id || raw.anime?.slug || raw.anime_slug || "",
    ),
    poster: raw.poster || raw.image || raw.thumb || raw.anime?.poster || "",
    score: raw.score || raw.rating || "",
    type: raw.type || "",
    episodes: raw.episodes || raw.total_episode || raw.episode_count || "",
    downloadUrl: normalizeBatchDownloads(raw),
  };
}

export function createOtakudesuProvider(fetchJson, { strict = false } = {}) {
  const OtakudesuProvider = {
    normalizeList: (data, defaultStatus = "") => {
      if (!Array.isArray(data)) return [];
      const isOngoingList =
        String(defaultStatus || "").toLowerCase() === "ongoing";

      return data.map((item) => {
        const slug = cleanSlug(item.slug || item.animeId || item.id);
        const epNum = cleanEpisodeNumber(
          item.current_episode ??
            item.episode_count ??
            item.episodes ??
            item.episode,
        );
        const statusStr = String(item.status || defaultStatus || "").toLowerCase();

        if (
          slug &&
          epNum &&
          (isOngoingList || statusStr.includes("ongoing") || statusStr.includes("on-going"))
        ) {
          rememberKnownEpisode(slug, epNum);
        }

        return {
          ...item,
          title: item.title || item.anime_name || "Tanpa Judul",
          slug,
          animeId: slug,
          poster: item.poster || item.image || item.thumb || "",
          episodes: epNum,
          episode: epNum,
          releaseDay: item.release_day || item.releaseDay || "",
          score: item.rating || item.score || "",
          status: item.status || defaultStatus,
          type:
            item.type ||
            item.release_day ||
            item.status ||
            defaultStatus ||
            "Anime",
          source: "otakudesu",
        };
      });
    },

    normalizePagination: (rawPagination) => {
      if (!rawPagination) return null;
      const currentPage = Number(
        rawPagination.current_page ?? rawPagination.currentPage ?? 1,
      );
      const totalPages = Number(
        rawPagination.last_visible_page ??
          rawPagination.totalPages ??
          rawPagination.total_pages ??
          currentPage,
      );
      const hasNextPage = Boolean(
        rawPagination.has_next_page ??
        rawPagination.hasNextPage ??
        currentPage < totalPages,
      );
      const hasPrevPage = Boolean(
        rawPagination.has_previous_page ??
        rawPagination.hasPrevPage ??
        currentPage > 1,
      );

      return {
        currentPage,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage
          ? Number(rawPagination.next_page ?? currentPage + 1)
          : null,
        prevPage: hasPrevPage
          ? Number(rawPagination.previous_page ?? currentPage - 1)
          : null,
        totalPages,
      };
    },

    normalizeDetail: (raw, fallbackSlug = "") => {
      if (!raw) return null;
      const slug = cleanSlug(raw.slug) || cleanSlug(fallbackSlug);

      const rawEpisodes = Array.isArray(raw.episode_lists)
        ? raw.episode_lists
        : Array.isArray(raw.episodeList)
          ? raw.episodeList
          : [];

      const mappedEpisodes = rawEpisodes.map((ep, idx) => {
        const epSlug = cleanSlug(ep.slug || ep.episodeId);
        const epNum =
          ep.episode_number ??
          ep.eps ??
          (ep.episode?.match(/Episode\s+([\d.]+)/i)?.[1] || idx + 1);
        return {
          title: ep.episode || ep.title || `Episode ${epNum}`,
          eps: epNum,
          episodeId: epSlug,
          slug: epSlug,
          date: ep.date || ep.release_date || "",
        };
      });

      if (
        mappedEpisodes.length > 1 &&
        Number(mappedEpisodes[0].eps) <
          Number(mappedEpisodes[mappedEpisodes.length - 1].eps)
      ) {
        mappedEpisodes.reverse();
      }

      const synopsisParagraphs =
        typeof raw.synopsis === "string"
          ? raw.synopsis
              .split(/\n+/)
              .map((p) => p.trim())
              .filter(Boolean)
          : Array.isArray(raw.synopsis?.paragraphs)
            ? raw.synopsis.paragraphs
            : [];

      const batchObj = raw.batch
        ? {
            ...raw.batch,
            batchId: cleanSlug(
              raw.batch.slug || raw.batch.batchId || raw.batch.batch_id,
            ),
          }
        : null;

      return {
        ...raw,
        slug,
        animeId: slug,
        title: raw.title || "",
        japanese: raw.japanese_title || raw.japanese || "",
        poster: raw.poster || raw.image || "",
        score: raw.rating || raw.score || "",
        studios: raw.studio || raw.studios || "",
        status: raw.status || "",
        type: raw.type || "TV",
        duration: raw.duration || "",
        synopsis: { paragraphs: synopsisParagraphs },
        genreList: normalizeGenres(raw.genres || raw.genreList),
        episodeList: mappedEpisodes,
        recommendedAnimeList: OtakudesuProvider.normalizeList(
          raw.recommendations || raw.recommendedAnimeList || [],
        ),
        batch: batchObj,
        source: "otakudesu",
      };
    },

    getHome: async () => {
      const parseHome = (res) => {
        const d = res?.data || {};
        return {
          ongoing: OtakudesuProvider.normalizeList(
            d.ongoing_anime || d.ongoing?.animeList || [],
            "Ongoing",
          ),
          completed: OtakudesuProvider.normalizeList(
            d.complete_anime || d.completed?.animeList || [],
            "Completed",
          ),
        };
      };

      try {
        return await runWithAnimeFailover(
          async () =>
            parseHome(
              await fetchJson(`${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.HOME}`),
            ),
          async () =>
            parseHome(
              await fetchJson(`${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.HOME}`),
            ),
          {
            isEmpty: (r) =>
              !r || (r.ongoing.length === 0 && r.completed.length === 0),
          },
        );
      } catch (err) {
        if (strict) throw err;
        return { ongoing: [], completed: [] };
      }
    },

    getOngoing: async (page = 1) => {
      const parseOngoing = (res) => {
        const d = res?.data || {};
        const list =
          d.ongoingAnimeData || d.animeList || (Array.isArray(d) ? d : []);
        return {
          data: OtakudesuProvider.normalizeList(list, "Ongoing"),
          pagination: OtakudesuProvider.normalizePagination(
            d.paginationData || d.pagination || res?.pagination,
          ),
        };
      };

      try {
        return await runWithAnimeFailover(
          async () =>
            parseOngoing(
              await fetchJson(
                `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.ONGOING}${page}`,
              ),
            ),
          async () =>
            parseOngoing(
              await fetchJson(
                `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.ONGOING}?page=${page}`,
              ),
            ),
          {
            isEmpty:
              Number(page) <= 1 ? (r) => !r || r.data.length === 0 : undefined,
          },
        );
      } catch (err) {
        if (strict) throw err;
        return { data: [], pagination: null };
      }
    },

    getCompleted: async (page = 1) => {
      const parseCompleted = (res) => {
        const d = res?.data || {};
        const list =
          d.completeAnimeData || d.animeList || (Array.isArray(d) ? d : []);
        return {
          data: OtakudesuProvider.normalizeList(list, "Completed"),
          pagination: OtakudesuProvider.normalizePagination(
            d.paginationData || d.pagination || res?.pagination,
          ),
        };
      };

      try {
        return await runWithAnimeFailover(
          async () =>
            parseCompleted(
              await fetchJson(
                `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.COMPLETE}${page}`,
              ),
            ),
          async () =>
            parseCompleted(
              await fetchJson(
                `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.COMPLETE}?page=${page}`,
              ),
            ),
          {
            isEmpty:
              Number(page) <= 1 ? (r) => !r || r.data.length === 0 : undefined,
          },
        );
      } catch (err) {
        if (strict) throw err;
        return { data: [], pagination: null };
      }
    },

    search: async (query) => {
      try {
        const cleanQuery = (query || "").trim().toLowerCase();
        if (!cleanQuery) return [];
        const encoded = encodeURIComponent(cleanQuery);
        const parseSearch = (res) => {
          const data = res?.data?.animeList || res?.data || [];
          return OtakudesuProvider.normalizeList(data);
        };

        return await runWithAnimeFailover(
          async () =>
            parseSearch(
              await fetchJson(
                `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.SEARCH}${encoded}`,
              ),
            ),
          async () =>
            parseSearch(
              await fetchJson(
                `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.SEARCH}${encoded}`,
              ),
            ),
        );
      } catch (err) {
        if (strict) throw err;
        return [];
      }
    },

    getDetail: async (slug) => {
      if (!slug) return null;
      try {
        const clean = cleanSlug(slug);
        const encoded = encodeURIComponent(slug);
        const knownEp = getKnownEpisode(clean);
        const isStale =
          knownEp > 0
            ? (payload) => getDetailMaxEpisode(payload) < knownEp
            : undefined;
        const narzOpts =
          knownEp > 0 ? { refreshQuery: `_ep=${knownEp}`, isStale } : undefined;
        const sankaOpts = knownEp > 0 ? { isStale } : undefined;

        return await runWithAnimeFailover(
          async () => {
            const res = await fetchJson(
              `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.DETAIL}${encoded}`,
              narzOpts,
            );
            return OtakudesuProvider.normalizeDetail(res?.data, slug);
          },
          async () => {
            const res = await fetchJson(
              `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.DETAIL}${encoded}`,
              sankaOpts,
            );
            return OtakudesuProvider.normalizeDetail(res?.data, slug);
          },
        );
      } catch (err) {
        if (strict) throw err;
        return null;
      }
    },

    getEpisode: async (slug) => {
      if (!slug) return null;
      const encoded = encodeURIComponent(slug);
      const parseEpisode = (res) => {
        const raw = res?.data;
        if (!raw) return null;

        const prevSlug = cleanSlug(
          typeof raw.previous_episode === "string"
            ? raw.previous_episode
            : raw.previous_episode?.slug || raw.prevEpisode?.episodeId,
        );
        const nextSlug = cleanSlug(
          typeof raw.next_episode === "string"
            ? raw.next_episode
            : raw.next_episode?.slug || raw.nextEpisode?.episodeId,
        );

        const qualities =
          Array.isArray(raw.server?.qualities) && raw.server.qualities.length > 0
            ? raw.server.qualities.map((q) => ({
                ...q,
                serverList: Array.isArray(q.serverList)
                  ? q.serverList.map((s) => {
                      const rawId =
                        typeof s.serverId === "string"
                          ? s.serverId.trim()
                          : s.serverId != null
                            ? String(s.serverId).trim()
                            : "";
                      const serverId =
                        !rawId ||
                        rawId.startsWith("http") ||
                        rawId.startsWith("sanka:")
                          ? rawId
                          : `sanka:${rawId}`;
                      return {
                        ...s,
                        serverId,
                        label:
                          s.label ||
                          `${s.title || "Server"} (${q.title || "HD"})`,
                      };
                    })
                  : [],
              }))
            : normalizeMirrorQualities(raw.mirrors, raw.anime?.otakudesu_url);

        return {
          ...raw,
          title: raw.episode || raw.title || "",
          animeId: cleanSlug(raw.anime?.slug || raw.animeId),
          defaultStreamingUrl: raw.stream_url || raw.defaultStreamingUrl || "",
          hasPrevEpisode: Boolean(
            (raw.hasPrevEpisode ?? raw.has_previous_episode) && prevSlug,
          ),
          prevEpisode: prevSlug ? { episodeId: prevSlug } : null,
          hasNextEpisode: Boolean(
            (raw.hasNextEpisode ?? raw.has_next_episode) && nextSlug,
          ),
          nextEpisode: nextSlug ? { episodeId: nextSlug } : null,
          server: { qualities },
          downloadUrls: raw.downloadUrl || raw.download_urls || null,
          info: {
            episodeList: Array.isArray(raw.info?.episodeList)
              ? raw.info.episodeList
              : [],
          },
        };
      };

      try {
        return await runWithAnimeFailover(
          async () =>
            parseEpisode(
              await fetchJson(
                `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.EPISODE}${encoded}`,
              ),
            ),
          async () =>
            parseEpisode(
              await fetchJson(
                `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.EPISODE}${encoded}`,
              ),
            ),
        );
      } catch (err) {
        if (strict) throw err;
        return null;
      }
    },

    getMovie: async (slug) => {
      if (!slug) return null;
      try {
        const res = await fetchJson(
          `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.MOVIE}${encodeURIComponent(slug)}`,
        );
        const raw = res?.data;
        if (!raw) return null;

        return {
          ...raw,
          title: raw.title || "",
          animeId: cleanSlug(slug),
          defaultStreamingUrl: raw.iframe_src || raw.stream_url || "",
          hasPrevEpisode: false,
          prevEpisode: null,
          hasNextEpisode: false,
          nextEpisode: null,
          server: {
            qualities: normalizeMirrorQualities(
              raw.mirrors,
              raw.anime?.otakudesu_url,
            ),
          },
          downloadUrls: raw.download_urls || null,
          info: { episodeList: [] },
          isMovie: true,
        };
      } catch (err) {
        if (strict) throw err;
        return null;
      }
    },

    getSchedule: async () => {
      const parseSchedule = (res) => {
        const days = Array.isArray(res?.data) ? res.data : [];
        return days.map((entry) => ({
          day: entry.day,
          anime_list: OtakudesuProvider.normalizeList(entry.anime_list || []),
        }));
      };

      try {
        return await runWithAnimeFailover(
          async () =>
            parseSchedule(
              await fetchJson(`${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.SCHEDULE}`),
            ),
          async () =>
            parseSchedule(
              await fetchJson(`${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.SCHEDULE}`),
            ),
          {
            isEmpty: (r) => !Array.isArray(r) || r.length === 0,
          },
        );
      } catch (err) {
        if (strict) throw err;
        return [];
      }
    },

    getGenres: async () => {
      const parseGenres = (res) =>
        normalizeGenres(res?.data?.genreList || res?.data || []);

      try {
        return await runWithAnimeFailover(
          async () =>
            parseGenres(
              await fetchJson(`${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.GENRES}`),
            ),
          async () =>
            parseGenres(
              await fetchJson(`${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.GENRES}`),
            ),
          {
            isEmpty: (r) => !Array.isArray(r) || r.length === 0,
          },
        );
      } catch (err) {
        if (strict) throw err;
        return [];
      }
    },

    getAnimeByGenre: async (slug, page = 1) => {
      const encoded = encodeURIComponent(slug);
      const parseGenreAnime = (res) => {
        const d = res?.data || {};
        const list =
          d.anime ||
          d.animeList ||
          d.genreAnimeData ||
          (Array.isArray(d) ? d : []);

        return {
          data: OtakudesuProvider.normalizeList(list),
          pagination: OtakudesuProvider.normalizePagination(
            d.paginationData || d.pagination || res?.pagination,
          ),
        };
      };

      try {
        const narzEndpoint =
          page > 1
            ? `${NARZ_ENDPOINTS.GENRES}/${encoded}?page=${page}`
            : `${NARZ_ENDPOINTS.GENRES}/${encoded}`;
        const sankaEndpoint = `${SANKA_ENDPOINTS.GENRES}/${encoded}?page=${page}`;

        return await runWithAnimeFailover(
          async () =>
            parseGenreAnime(
              await fetchJson(`${NARZ_ANIME_BASE}${narzEndpoint}`),
            ),
          async () =>
            parseGenreAnime(
              await fetchJson(`${SANKA_ANIME_BASE}${sankaEndpoint}`),
            ),
          {
            isEmpty:
              Number(page) <= 1 ? (r) => !r || r.data.length === 0 : undefined,
          },
        );
      } catch (err) {
        if (strict) throw err;
        return { data: [], pagination: null };
      }
    },

    getBatch: async (slug) => {
      if (!slug) return null;
      const encoded = encodeURIComponent(slug);
      try {
        return await runWithAnimeFailover(
          async () => {
            const res = await fetchJson(
              `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.BATCH}${encoded}`,
            );
            return normalizeBatch(res?.data, slug);
          },
          async () => {
            const res = await fetchJson(
              `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.BATCH}${encoded}`,
            );
            return normalizeBatch(res?.data, slug);
          },
        );
      } catch (err) {
        if (strict) throw err;
        return null;
      }
    },

    getServerUrl: async (serverId) => {
      if (!serverId) return null;
      const raw = String(serverId).trim();
      if (!raw) return null;
      if (raw.startsWith("http")) return raw;

      try {
        if (raw.startsWith("sanka:")) {
          const id = raw.slice("sanka:".length).trim();
          if (!id) return null;
          const res = await fetchJson(
            `${SANKA_ANIME_BASE}${SANKA_ENDPOINTS.SERVER}${encodeURIComponent(id)}`,
          );
          const url = res?.data?.url || res?.url || null;
          return typeof url === "string" ? url : null;
        }

        const [host, content] = raw.includes("|")
          ? raw.split("|", 2)
          : ["otakudesu.show", raw];

        const res = await fetchJson(
          `${NARZ_ANIME_BASE}${NARZ_ENDPOINTS.MIRROR}?content=${encodeURIComponent(content)}&host=${encodeURIComponent(host)}`,
        );
        const url = res?.data?.url || res?.url || null;
        return typeof url === "string" ? url : null;
      } catch (err) {
        if (strict) throw err;
        return null;
      }
    },
  };

  return OtakudesuProvider;
}