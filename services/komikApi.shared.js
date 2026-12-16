// Provider Komik (Shinigami via Narz API + Cloudflare Worker).
import { proxyImage } from "@/utils/shinigamiProxy";
import { NARZ_COMIC_BASE } from "./core/narzConfig";
import { getTTLSeconds } from "./core/ttl";

export const NARZ_COMIC_URL = NARZ_COMIC_BASE;

export const COMIC_ENDPOINTS = {
  LIST: "/list",
  SEARCH: "/search",
  TOP: "/top",
  RECOMMENDATIONS: "/recommendations",
  GENRES: "/genres",
  COMICS: "/comics/",
  CHAPTERS: "/chapters/",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toSlug(title) {
  if (!title) return "";
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function formatChapterItem(ch) {
  const uuid = ch.id || ch.chapterId || ch.slug;
  const chNum = ch.number ?? ch.chapterNumber ?? "";
  return {
    chapterId: uuid,
    title: ch.title || `Chapter ${chNum}`,
    slug: `chapter-${chNum}-${uuid}`,
    chapterNumber: chNum,
    views: ch.views || 0,
    createdAt: ch.date || ch.release_date || "",
  };
}

function normalizeListPagination(rawPag, fallbackPage = 1) {
  if (!rawPag) return null;
  const currentPage = Number(rawPag.page ?? rawPag.currentPage ?? fallbackPage);
  const hasPrevPage = Boolean(rawPag.hasPrev ?? currentPage > 1);
  const hasNextPage = Boolean(rawPag.hasNext);

  return {
    currentPage,
    // Narz /comic/list tidak mengirim totalPages -> set 1 agar Pagination.jsx tampil "Halaman X"
    totalPages: 1,
    hasPrevPage,
    hasNextPage,
    prevPage: hasPrevPage ? currentPage - 1 : null,
    nextPage: hasNextPage ? currentPage + 1 : null,
  };
}

export function createKomikProvider({ fetchComic, cache }) {
  const {
    getCache,
    setCache,
    withSingleflight,
    registerMangaSlug,
    getMangaUuid,
  } = cache;

  const ttlFor = (endpoint) => getTTLSeconds(`${NARZ_COMIC_URL}${endpoint}`);
  const fetchAPI = (endpoint, ttlSeconds) =>
    fetchComic(endpoint, ttlSeconds ?? ttlFor(endpoint));

  function extractAndRegisterSlug(item) {
    const uuid = item.id || item.manga_id || "";
    const readableSlug = toSlug(item.title) || item.slug || uuid;
    if (uuid) {
      registerMangaSlug(readableSlug, uuid);
      if (item.slug && item.slug !== readableSlug) {
        registerMangaSlug(item.slug, uuid);
      }
    }
    return readableSlug;
  }

  function formatComicCard(item) {
    const uuid = item.id || item.manga_id || "";
    const rawCover =
      item.coverProxy || item.poster || item.cover || item.image || "";

    return {
      title: item.title || "Tanpa Judul",
      slug: extractAndRegisterSlug(item),
      mangaId: uuid,
      image: proxyImage(rawCover),
      chapter:
        item.chapter ||
        (item.chapterNumber != null ? `Ch. ${item.chapterNumber}` : ""),
      score: item.rating || item.score || "",
      type: item.type || item.format || "Manhwa",
      status: item.status || "",
      source: "shinigami",
    };
  }

  async function resolveMangaId(slugOrId) {
    if (!slugOrId) return "";
    if (UUID_REGEX.test(slugOrId)) return slugOrId;

    const registeredUuid = getMangaUuid(slugOrId);
    if (registeredUuid) return registeredUuid;

    const keyword = slugOrId.replace(/-/g, " ");
    try {
      const searchRes = await fetchAPI(
        `${COMIC_ENDPOINTS.SEARCH}?q=${encodeURIComponent(keyword)}&limit=10`,
      );
      const items = searchRes?.data?.items || [];
      if (Array.isArray(items) && items.length > 0) {
        items.forEach((it) => extractAndRegisterSlug(it));
        const matched =
          items.find(
            (item) =>
              item.id === slugOrId ||
              item.slug === slugOrId ||
              toSlug(item.title) === slugOrId ||
              item.title?.toLowerCase().includes(keyword.toLowerCase()),
          ) || items[0];

        if (matched?.id) {
          registerMangaSlug(slugOrId, matched.id);
          return matched.id;
        }
      }
    } catch (e) {
      console.error("Gagal resolve manga ID:", e.message);
    }
    return "";
  }

  const getDetail = async (slugOrId) => {
    if (!slugOrId) return null;

    const detailCacheKey = `komik_detail_v4_${slugOrId}`;
    const cachedDetail = getCache(detailCacheKey);
    if (cachedDetail) return cachedDetail;

    return withSingleflight(detailCacheKey, async () => {
      const mangaId = await resolveMangaId(slugOrId);
      if (!UUID_REGEX.test(mangaId)) return null;

      const endpoint = `${COMIC_ENDPOINTS.COMICS}${mangaId}`;
      const detailRes = await fetchAPI(endpoint);
      const raw = detailRes?.data;
      if (!raw) return null;

      if (raw.id) {
        registerMangaSlug(slugOrId, raw.id);
        if (raw.title) registerMangaSlug(toSlug(raw.title), raw.id);
      }

      const chapters = Array.isArray(raw.chapters)
        ? raw.chapters.map(formatChapterItem)
        : [];

      const assembled = {
        title: raw.title,
        slug: toSlug(raw.title) || raw.id,
        mangaId: raw.id,
        image: proxyImage(raw.coverProxy || raw.poster || raw.cover),
        synopsis: raw.synopsis || "Tidak ada sinopsis.",
        genres: Array.isArray(raw.genres)
          ? raw.genres.map((g) => g.title || g.name || String(g))
          : [],
        author: raw.author || "-",
        artist: raw.artist || "-",
        status: raw.status || "Unknown",
        score: raw.rating || "",
        type: raw.type || "Manhwa",
        chapters,
        // Narz mengembalikan seluruh daftar chapter dalam 1 panggilan
        chaptersPagination: {
          currentPage: 1,
          totalPages: 1,
          totalRecord: chapters.length,
          pageSize: chapters.length,
        },
      };

      setCache(detailCacheKey, assembled, ttlFor(endpoint));
      return assembled;
    });
  };

  const getChapter = async (mangaSlugOrId, chapterSlugOrNum) => {
    if (!chapterSlugOrNum) return null;

    const chapterCacheKey = `komik_chapter_v4_${mangaSlugOrId}_${chapterSlugOrNum}`;
    const cachedChapter = getCache(chapterCacheKey);
    if (cachedChapter) return cachedChapter;

    return withSingleflight(chapterCacheKey, async () => {
      let targetChapterId = chapterSlugOrNum;

      if (!UUID_REGEX.test(targetChapterId)) {
        const uuidMatch = targetChapterId.match(
          /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
        );
        if (uuidMatch) {
          targetChapterId = uuidMatch[1];
        } else {
          const detail = await getDetail(mangaSlugOrId);
          const cleanNum = String(chapterSlugOrNum).replace(/[^0-9.]/g, "");
          const found = (detail?.chapters || []).find(
            (ch) => String(ch.chapterNumber) === cleanNum,
          );
          if (found) targetChapterId = found.chapterId;
        }
      }

      if (!UUID_REGEX.test(targetChapterId)) return null;

      const endpoint = `${COMIC_ENDPOINTS.CHAPTERS}${targetChapterId}`;
      const res = await fetchAPI(endpoint);
      const raw = res?.data;
      if (!raw) return null;

      // Prioritaskan signed proxy URL dari Narz agar aman dari blokir hotlink
      const rawImages =
        Array.isArray(raw.proxy) && raw.proxy.length > 0
          ? raw.proxy
          : Array.isArray(raw.images) && raw.images.length > 0
            ? raw.images
            : Array.isArray(raw.pages)
              ? raw.pages.map((p) => p.hd || p.low)
              : [];

      const nav = raw.navigation || {};
      const formatChSlug = (num, id) =>
        id ? `chapter-${num ?? "0"}-${id}` : null;

      const result = {
        chapterTitle:
          raw.title ||
          (raw.number != null ? `Chapter ${raw.number}` : "Chapter"),
        createdAt: raw.date || "",
        images: rawImages.filter(Boolean).map((img) => proxyImage(img)),
        prevChapterSlug: formatChSlug(nav.prevNumber, nav.prev),
        nextChapterSlug: formatChSlug(nav.nextNumber, nav.next),
      };

      setCache(chapterCacheKey, result, ttlFor(endpoint));
      return result;
    });
  };

  const KomikProvider = {
    getHome: async () => {
      const [lat, pop] = await Promise.allSettled([
        KomikProvider.getLatest(1, 10),
        KomikProvider.getPopular({ limit: 10 }),
      ]);

      if (lat.status === "rejected" && pop.status === "rejected") {
        throw lat.reason;
      }

      return {
        latest: lat.status === "fulfilled" ? lat.value.data : [],
        popular: pop.status === "fulfilled" ? pop.value.data : [],
        recommendations: [],
        errors: {
          latest: lat.status === "rejected" ? lat.reason : null,
          popular: pop.status === "rejected" ? pop.reason : null,
        },
      };
    },

    getLatest: async (page = 1, limit = 24) => {
      const res = await fetchAPI(
        `${COMIC_ENDPOINTS.LIST}?isUpdate=1&page=${page}&limit=${limit}`,
      );
      const d = res?.data || {};
      return {
        data: (d.items || []).map(formatComicCard),
        pagination: normalizeListPagination(d.pagination, page),
      };
    },

    // Mendukung cursor pagination Narz (/api/v1/comic/top)
    getPopular: async (opts = {}) => {
      const params =
        typeof opts === "object" && opts !== null ? opts : { limit: 24 };
      const filter = params.filter || "all_time";
      const limit = params.limit || 24;
      const cursor = params.cursor || "";

      const qs = new URLSearchParams({
        filter,
        limit: String(limit),
      });
      if (cursor) qs.set("cursor", cursor);

      const res = await fetchAPI(`${COMIC_ENDPOINTS.TOP}?${qs.toString()}`);
      const d = res?.data || {};
      return {
        data: (d.items || []).map(formatComicCard),
        cursor: d.cursor || { next: null, hasNext: false },
        pagination: null,
      };
    },

    getGenres: async () => {
      const res = await fetchAPI(COMIC_ENDPOINTS.GENRES);
      const items = res?.data?.items || res?.data || [];
      return items.map((g) => ({
        name: g.title || g.name || "Unknown",
        slug: g.slug || g.id || "",
      }));
    },

    search: async (keyword, page = 1, limit = 20) => {
      const cleanKeyword = (keyword || "").trim().toLowerCase();
      if (!cleanKeyword) return { data: [], pagination: null, message: null };

      const cacheKey = `komik_search_v4_${cleanKeyword}_p${page}`;
      const cached = getCache(cacheKey);
      if (cached) return cached;

      return withSingleflight(cacheKey, async () => {
        const endpoint = `${COMIC_ENDPOINTS.SEARCH}?q=${encodeURIComponent(cleanKeyword)}&page=${page}&limit=${limit}`;
        const res = await fetchAPI(endpoint);
        const d = res?.data || {};
        const output = {
          data: (d.items || []).map(formatComicCard),
          pagination: normalizeListPagination(d.pagination, page),
          message: null,
        };
        if (output.data.length > 0)
          setCache(cacheKey, output, ttlFor(endpoint));
        return output;
      });
    },

    getKomikByGenre: async (genreSlug, page = 1, limit = 24) => {
      const res = await fetchAPI(
        `${COMIC_ENDPOINTS.LIST}?genre=${encodeURIComponent(genreSlug)}&page=${page}&limit=${limit}`,
      );
      const d = res?.data || {};
      return {
        data: (d.items || []).map(formatComicCard),
        pagination: normalizeListPagination(d.pagination, page),
      };
    },

    getAdvancedSearch: async (
      format = "",
      page = 1,
      status = "",
      genre = "",
    ) => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "24",
      });
      if (format) qs.set("format", format.toLowerCase());
      if (genre) qs.set("genre", genre);

      const res = await fetchAPI(`${COMIC_ENDPOINTS.LIST}?${qs.toString()}`);
      const d = res?.data || {};
      let items = (d.items || []).map(formatComicCard);

      // Narz /comic/list belum menyediakan param query status -> filter di sisi klien
      if (status) {
        const target = status.toLowerCase();
        items = items.filter(
          (it) => (it.status || "").toLowerCase() === target,
        );
      }

      return {
        data: items,
        pagination: normalizeListPagination(d.pagination, page),
      };
    },

    // Tidak lagi perlu pagination chapter tambahan karena detail sudah full chapter
    getChaptersPage: async () => ({ chapters: [], pagination: null }),

    getDetail,
    getChapter,
  };

  return KomikProvider;
}
