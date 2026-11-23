// Logika provider komik (normalisasi + assemble data), tanpa urusan fetch.
// Fetcher & cache disuntik lewat createKomikProvider(), jadi file yang sama
// bisa dipakai versi server (komikApi.js) dan versi browser (komikApi.client.js).
import { proxyImage } from "@/utils/shinigamiProxy";

const ENV_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://www.sankavollerei.web.id/comic";
let FIXED_URL = ENV_URL;
if (FIXED_URL.includes("https://sankavollerei")) {
  FIXED_URL = FIXED_URL.replace(
    "https://sankavollerei",
    "https://www.sankavollerei",
  );
}

export const SHINIGAMI_BASE_URL = FIXED_URL.includes("shinigami")
  ? FIXED_URL
  : `${FIXED_URL}/shinigami`;
export const KOMIKU_BASE_URL = FIXED_URL.includes("shinigami")
  ? FIXED_URL.replace("/shinigami", "")
  : FIXED_URL;

export const SHINIGAMI_ENDPOINTS = {
  HOME: "/home",
  LATEST: "/latest",
  POPULAR: "/popular",
  SEARCH: "/search/",
  DETAIL: "/detail/",
  CHAPTERS: "/chapters/",
  READ: "/read/",
  GENRES: "/genres",
  ADVANCED_SEARCH: "/advanced-search",
};

export const KOMIKU_ENDPOINTS = {
  SEARCH: "/search?q=",
  DETAIL: "/comic/",
  CHAPTER: "/chapter/",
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

// Helper format item chapter Shinigami (dipakai di getDetail & getChaptersPage)
function formatShinigamiChapter(ch) {
  const uuid = ch.chapter_id || ch.id;
  const chNum = ch.chapter_number;
  return {
    chapterId: uuid,
    title: ch.chapter_title
      ? `Chapter ${chNum}: ${ch.chapter_title}`
      : `Chapter ${chNum}`,
    slug: `chapter-${chNum}-${uuid}`,
    chapterNumber: chNum,
    views: ch.views || 0,
    createdAt: ch.release_date || ch.updated_at || "",
  };
}

function normalizeKomikuSearch(item) {
  return {
    title: item.title,
    slug: `komikudetail-${item.slug}`,
    image: proxyImage(item.thumbnail),
    chapter: item.description || "",
    score: "",
    type: item.type || "Manga",
    source: "komiku",
  };
}

function normalizeKomikuDetail(raw) {
  const chapters = (raw.chapters || []).map((ch) => {
    const chNumMatch = ch.chapter.match(/([0-9.]+)/);
    const chNum = chNumMatch ? chNumMatch[1] : ch.chapter;
    return {
      chapterId: ch.slug,
      title: ch.chapter,
      slug: ch.slug,
      chapterNumber: chNum,
      createdAt: ch.date || "",
    };
  });

  return {
    title: raw.title,
    slug: `komikudetail-${raw.slug}`,
    mangaId: `komikudetail-${raw.slug}`,
    image: proxyImage(raw.image),
    synopsis: raw.synopsis || raw.synopsis_full || "Tidak ada sinopsis.",
    genres: raw.genres?.map((g) => g.name) || [],
    author: raw.metadata?.author || "-",
    artist: "-",
    status: raw.metadata?.status || "Unknown",
    score: "",
    type: raw.metadata?.type || "Manga",
    source: "komiku",
    chapters,
    chaptersPagination: {
      currentPage: 1,
      totalPages: 1,
      totalRecord: chapters.length,
      pageSize: chapters.length,
    },
  };
}

function cleanChapterSlug(val) {
  if (!val || typeof val !== "string") return null;
  if (val === "false" || val === "null") return null;
  const parts = val.split("/").filter(Boolean);
  return parts[parts.length - 1] || null;
}

function normalizeKomikuChapter(raw) {
  const imagesList =
    raw.imagesproxy && raw.imagesproxy.length > 0
      ? raw.imagesproxy
      : raw.images || [];
  const prevRaw =
    raw.navigation?.previousChapter ||
    raw.navigation?.prev_chapter ||
    raw.prev_chapter ||
    null;
  const nextRaw =
    raw.navigation?.nextChapter ||
    raw.navigation?.next_chapter ||
    raw.next_chapter ||
    null;

  return {
    chapterTitle: raw.chapter_title || raw.manga_title || "Chapter",
    createdAt: "",
    images: imagesList,
    prevChapterSlug: cleanChapterSlug(prevRaw),
    nextChapterSlug: cleanChapterSlug(nextRaw),
  };
}

export function createKomikProvider({ fetchShinigami, fetchKomiku, cache }) {
  const {
    getCache,
    setCache,
    withSingleflight,
    registerMangaSlug,
    getMangaUuid,
  } = cache;
  const fetchAPI = (endpoint, ttlSeconds) =>
    fetchShinigami(endpoint, ttlSeconds);
  const fetchKomikuAPI = (endpoint, ttlSeconds = 3600) =>
    fetchKomiku(endpoint, ttlSeconds);

  function extractAndRegisterSlug(item) {
    const slug = item.slug || toSlug(item.title) || item.manga_id || "";
    if (item.manga_id) {
      registerMangaSlug(slug, item.manga_id);
      if (item.title) registerMangaSlug(toSlug(item.title), item.manga_id);
    }
    return slug;
  }

  function formatShinigamiCard(item) {
    return {
      title: item.title,
      slug: extractAndRegisterSlug(item),
      mangaId: item.manga_id,
      image: proxyImage(item.cover_portrait || item.cover || item.thumbnail),
      chapter: item.chapter || item.latest_chapter || "",
      score: item.rating || item.score || "",
      type: item.format || item.type || "Manhwa",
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
        `${SHINIGAMI_ENDPOINTS.SEARCH}${encodeURIComponent(keyword)}`,
        7 * 24 * 3600,
      );
      const items = searchRes?.data || searchRes || [];
      if (Array.isArray(items) && items.length > 0) {
        items.forEach((it) => extractAndRegisterSlug(it));

        const matched =
          items.find(
            (item) =>
              item.slug === slugOrId ||
              toSlug(item.title) === slugOrId ||
              item.title?.toLowerCase().includes(keyword.toLowerCase()),
          ) || items[0];

        const resolved = matched.manga_id || matched.slug;
        if (resolved) {
          registerMangaSlug(slugOrId, resolved);
          return resolved;
        }
      }
    } catch (e) {
      console.error("Gagal resolve manga ID:", e.message);
    }
    return slugOrId;
  }

  const getDetail = async (slugOrId) => {
    if (!slugOrId) return null;

    const detailCacheKey = `komik_detail_assembled_${slugOrId}`;
    const cachedDetail = getCache(detailCacheKey);
    if (cachedDetail) return cachedDetail;

    return withSingleflight(detailCacheKey, async () => {
      if (slugOrId.startsWith("komikudetail-")) {
        const realSlug = slugOrId.replace("komikudetail-", "");
        const komikuJson = await fetchKomikuAPI(
          `${KOMIKU_ENDPOINTS.DETAIL}${realSlug}`,
          7200,
        );
        if (komikuJson && !komikuJson.error) {
          const result = normalizeKomikuDetail(komikuJson);
          setCache(detailCacheKey, result, 7200);
          return result;
        }
        return null;
      }

      const mangaId = await resolveMangaId(slugOrId);
      const [detailRes, chaptersFirstPageRes] = await Promise.all([
        fetchAPI(`${SHINIGAMI_ENDPOINTS.DETAIL}${mangaId}`, 7200),
        fetchAPI(`${SHINIGAMI_ENDPOINTS.CHAPTERS}${mangaId}?page=1`, 1800),
      ]);

      const raw = detailRes?.data;
      if (!raw) return null;

      if (raw.manga_id) {
        registerMangaSlug(slugOrId, raw.manga_id);
        if (raw.title) registerMangaSlug(toSlug(raw.title), raw.manga_id);
      }

      const chaptersList = chaptersFirstPageRes?.data || [];
      const rawPagination = chaptersFirstPageRes?.pagination || null;

      const typeFormat =
        Array.isArray(raw.format) && raw.format.length > 0
          ? raw.format[0].name
          : raw.format || "Manhwa";

      const assembled = {
        title: raw.title,
        slug: raw.manga_id,
        mangaId: raw.manga_id,
        image: proxyImage(raw.cover_portrait || raw.cover),
        synopsis: raw.description || "Tidak ada sinopsis.",
        genres: raw.genres?.map((g) => g.name) || [],
        author: raw.authors?.map((a) => a.name).join(", ") || "-",
        artist: raw.artists?.map((a) => a.name).join(", ") || "-",
        status: raw.status || "Unknown",
        score: raw.rating || "",
        type: typeFormat,
        chapters: chaptersList.map(formatShinigamiChapter),
        chaptersPagination: {
          currentPage: Number(rawPagination?.current_page) || 1,
          totalPages: Number(rawPagination?.total_pages) || 1,
          totalRecord:
            Number(rawPagination?.total_record) || chaptersList.length,
          pageSize: Number(rawPagination?.page_size) || 24,
        },
      };

      setCache(detailCacheKey, assembled, 1800);
      return assembled;
    });
  };

  const getChapter = async (mangaSlugOrId, chapterSlugOrNum) => {
    if (!chapterSlugOrNum) return null;

    const chapterCacheKey = `komik_chapter_assembled_${mangaSlugOrId}_${chapterSlugOrNum}`;
    const cachedChapter = getCache(chapterCacheKey);
    if (cachedChapter) return cachedChapter;

    return withSingleflight(chapterCacheKey, async () => {
      if (
        typeof mangaSlugOrId === "string" &&
        mangaSlugOrId.startsWith("komikudetail-")
      ) {
        const targetSlug = chapterSlugOrNum.replace("komikuchapter-", "");
        const komikuRes = await fetchKomikuAPI(
          `${KOMIKU_ENDPOINTS.CHAPTER}${targetSlug}`,
          86400,
        );
        if (komikuRes && !komikuRes.error) {
          const normalized = normalizeKomikuChapter(komikuRes);
          setCache(chapterCacheKey, normalized, 86400);
          return normalized;
        }
        return null;
      }

      let targetChapterId = chapterSlugOrNum;

      if (!UUID_REGEX.test(targetChapterId)) {
        const uuidMatch = targetChapterId.match(
          /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i,
        );
        if (uuidMatch) {
          targetChapterId = uuidMatch[1];
        } else {
          const mangaId = await resolveMangaId(mangaSlugOrId);
          const cleanNum = String(chapterSlugOrNum).replace(/[^0-9.]/g, "");
          const detailRes = await fetchAPI(
            `${SHINIGAMI_ENDPOINTS.CHAPTERS}${mangaId}?page=1`,
            1800,
          );
          const found = (detailRes?.data || []).find(
            (ch) => String(ch.chapter_number) === cleanNum,
          );
          if (found) targetChapterId = found.chapter_id;
        }
      }

      if (!UUID_REGEX.test(targetChapterId)) return null;

      const res = await fetchAPI(
        `${SHINIGAMI_ENDPOINTS.READ}${targetChapterId}`,
        86400,
      );
      if (!res || !res.data) return null;

      const raw = res.data;
      const rawImages = raw.images || raw.pages || [];
      const formatChSlug = (chNum, chId) =>
        chId ? `chapter-${chNum ?? "0"}-${chId}` : null;
      const prevChapter = raw.prev_chapter || null;
      const nextChapter = raw.next_chapter || null;

      const result = {
        chapterTitle: raw.chapter_number
          ? `Chapter ${raw.chapter_number}`
          : raw.chapter_title || raw.title || "",
        createdAt: raw.updated_at || raw.release_date || "",
        images: rawImages.map((img) =>
          proxyImage(typeof img === "string" ? img : img.url || img.image),
        ),
        prevChapterSlug: prevChapter?.chapter_id
          ? formatChSlug(prevChapter.chapter_number, prevChapter.chapter_id)
          : null,
        nextChapterSlug: nextChapter?.chapter_id
          ? formatChSlug(nextChapter.chapter_number, nextChapter.chapter_id)
          : null,
      };

      setCache(chapterCacheKey, result, 86400);
      return result;
    });
  };

  const KomikProvider = {
    getHome: async () => {
      // Kalau /home sedang rusak di server penyedia, jangan ditembak lagi selama 5 menit
      const homeBroken = getCache("komik_home_broken");
      let res = null;
      if (!homeBroken) {
        try {
          res = await fetchAPI(SHINIGAMI_ENDPOINTS.HOME, 1800);
        } catch (err) {
          // clientFetcher melempar emptyUpstream kalau semua daftar /home kosong.
          // Error lain (429, 403, timeout) tetap dilempar: fallback di bawah tidak akan menolong.
          if (!err?.emptyUpstream && !(err?.status >= 500)) throw err;
        }
      }

      const formatItems = (list) => {
        if (!Array.isArray(list)) return [];
        return list.map((item) => ({
          title: item.title,
          slug: extractAndRegisterSlug(item),
          mangaId: item.manga_id,
          image: proxyImage(
            item.cover_portrait || item.cover || item.thumbnail,
          ),
          chapter: item.chapter || item.latest_chapter || "",
          score: item.rating || item.score || "",
          type: item.format || item.type || "Manhwa",
        }));
      };

      const home = res
        ? {
            latest: formatItems(res.data?.latest || res.latest),
            popular: formatItems(res.data?.popular || res.popular),
            recommendations: formatItems(
              res.data?.recommended ||
                res.data?.recommendations ||
                res.recommended ||
                res.recommendations,
            ),
          }
        : { latest: [], popular: [], recommendations: [] };

      if (
        home.latest.length ||
        home.popular.length ||
        home.recommendations.length
      ) {
        return home;
      }

      // FALLBACK: /home kosong atau error server -> rakit dari endpoint yang masih hidup.
      setCache("komik_home_broken", true, 300);
      const popularFail = getCache("komik_popular_fail"); // jangan menembak endpoint yang baru gagal
      const [lat, pop] = await Promise.allSettled([
        KomikProvider.getLatest(1),
        popularFail ? Promise.reject(popularFail) : KomikProvider.getPopular(1),
      ]);
      if (pop.status === "rejected" && !popularFail) {
        setCache("komik_popular_fail", pop.reason, 120);
      }
      // dua-duanya gagal: lempar error aslinya (UI menampilkan pesan + tombol coba lagi)
      if (lat.status === "rejected" && pop.status === "rejected")
        throw lat.reason;

      return {
        latest: lat.status === "fulfilled" ? lat.value.data.slice(0, 10) : [],
        popular: pop.status === "fulfilled" ? pop.value.data.slice(0, 10) : [],
        recommendations: [],
        fallback: true,
        // dipakai UI kalau mau menampilkan "bagian ini gagal" per baris
        errors: {
          latest: lat.status === "rejected" ? lat.reason : null,
          popular: pop.status === "rejected" ? pop.reason : null,
        },
      };
    },

    getLatest: async (page = 1) => {
      const res = await fetchAPI(
        `${SHINIGAMI_ENDPOINTS.LATEST}?page=${page}`,
        1200,
      );
      if (!res) return { data: [], pagination: null };
      return {
        data: (res.data || []).map((item) => ({
          title: item.title,
          slug: extractAndRegisterSlug(item),
          mangaId: item.manga_id,
          image: proxyImage(
            item.cover_portrait || item.cover || item.thumbnail,
          ),
          chapter: item.chapter || item.latest_chapter || "",
          score: item.rating || "",
          type: item.format || item.type || "Manhwa",
        })),
        pagination: res.pagination || null,
      };
    },

    getPopular: async (page = 1) => {
      const res = await fetchAPI(
        `${SHINIGAMI_ENDPOINTS.POPULAR}?page=${page}`,
        3600,
      );
      if (!res) return { data: [], pagination: null };
      return {
        data: (res.data || []).map((item) => ({
          title: item.title,
          slug: extractAndRegisterSlug(item),
          mangaId: item.manga_id,
          image: proxyImage(
            item.cover_portrait || item.cover || item.thumbnail,
          ),
          chapter: item.chapter || item.latest_chapter || "",
          score: item.rating || "",
          type: item.format || item.type || "Manhwa",
        })),
        pagination: res.pagination || null,
      };
    },

    getGenres: async () => {
      const res = await fetchAPI(SHINIGAMI_ENDPOINTS.GENRES, 7 * 24 * 3600);
      if (!res || !res.data) return [];
      return res.data.map((genre) => ({
        name: genre.name || genre.title || "Unknown",
        slug: genre.slug || genre.id || "",
      }));
    },

    search: async (keyword, page = 1) => {
      const cleanKeyword = (keyword || "").trim().toLowerCase();
      if (!cleanKeyword) return { data: [], pagination: null, message: null };

      const searchCacheKey = `komik_combined_search_${cleanKeyword}_p${page}`;
      const cachedSearch = getCache(searchCacheKey);
      if (cachedSearch) return cachedSearch;

      return withSingleflight(searchCacheKey, async () => {
        // Halaman 1 tanpa ?page=1 agar sesuai endpoint resmi & kena cache Cloudflare
        const shinigamiUrl =
          page > 1
            ? `${SHINIGAMI_ENDPOINTS.SEARCH}${encodeURIComponent(cleanKeyword)}?page=${page}`
            : `${SHINIGAMI_ENDPOINTS.SEARCH}${encodeURIComponent(cleanKeyword)}`;

        const [shinigamiSettled, komikuSettled] = await Promise.allSettled([
          fetchAPI(shinigamiUrl, 1800),
          fetchKomikuAPI(
            `${KOMIKU_ENDPOINTS.SEARCH}${encodeURIComponent(cleanKeyword)}`,
            1800,
          ),
        ]);

        // Hanya lempar error jika KEDUA sumber (Shinigami & Komiku) sama-sama gagal
        if (
          shinigamiSettled.status === "rejected" &&
          komikuSettled.status === "rejected"
        ) {
          throw shinigamiSettled.reason;
        }

        const shinigamiRes =
          shinigamiSettled.status === "fulfilled"
            ? shinigamiSettled.value
            : null;
        const komikuJson =
          komikuSettled.status === "fulfilled" ? komikuSettled.value : null;

        const shinigamiList = shinigamiRes?.data || shinigamiRes || [];
        const pagination = shinigamiRes?.pagination || null;
        const komikuList =
          komikuJson?.status && Array.isArray(komikuJson.data)
            ? komikuJson.data.map(normalizeKomikuSearch)
            : [];

        const formattedShinigami = Array.isArray(shinigamiList)
          ? shinigamiList.map(formatShinigamiCard)
          : [];

        const combinedMap = new Map();
        [...formattedShinigami, ...komikuList].forEach((item) => {
          if (!item?.title) return;
          const cleanTitle = item.title.toLowerCase().trim();
          if (!combinedMap.has(cleanTitle)) {
            combinedMap.set(cleanTitle, item);
          }
        });

        const finalOutput = {
          data: Array.from(combinedMap.values()),
          pagination,
          message: null,
        };

        if (finalOutput.data.length > 0) {
          setCache(searchCacheKey, finalOutput, 1800);
        }

        return finalOutput;
      });
    },

    getKomikByGenre: async (genreSlug, page = 1) => {
      const endpoint = `${SHINIGAMI_ENDPOINTS.ADVANCED_SEARCH}?genre_include=${genreSlug}&page=${page}`;
      const res = await fetchAPI(endpoint, 3600);
      if (!res) return { data: [], pagination: null };
      return {
        data: (res.data || []).map((item) => ({
          ...formatShinigamiCard(item),
          chapter: item.latest_chapter
            ? `Chapter ${item.latest_chapter}`
            : item.chapter || "",
        })),
        pagination: res.pagination || null,
      };
    },

    getAdvancedSearch: async (
      format = "",
      page = 1,
      status = "",
      genre = "",
    ) => {
      let endpoint = `${SHINIGAMI_ENDPOINTS.ADVANCED_SEARCH}?page=${page}`;
      if (format) endpoint += `&format=${encodeIComponent(format)}`;
      if (status) endpoint += `&status=${encodeURIComponent(status)}`;
      if (genre) endpoint += `&genre_include=${encodeURIComponent(genre)}`;

      const res = await fetchAPI(endpoint, 1800);
      if (!res) return { data: [], pagination: null };
      return {
        data: (res.data || []).map((item) => ({
          ...formatShinigamiCard(item),
          chapter: item.latest_chapter
            ? `Chapter ${item.latest_chapter}`
            : item.chapter || "",
        })),
        pagination: res.pagination || null,
      };
    },

    getChaptersPage: async (mangaSlugOrId, page = 2) => {
      const cleanPage = Math.max(1, Number(page) || 1);
      const mangaId = await resolveMangaId(mangaSlugOrId);
      if (!mangaId) return { chapters: [], pagination: null };

      const ttl = cleanPage === 1 ? 1800 : 12 * 3600;
      const res = await fetchAPI(
        `${SHINIGAMI_ENDPOINTS.CHAPTERS}${mangaId}?page=${cleanPage}`,
        ttl,
      );

      if (!res || !Array.isArray(res.data)) {
        return { chapters: [], pagination: null };
      }

      const rawPag = res.pagination || {};
      return {
        chapters: res.data.map(formatShinigamiChapter),
        pagination: {
          currentPage: Number(rawPag.current_page) || cleanPage,
          totalPages: Number(rawPag.total_pages) || cleanPage,
          totalRecord: Number(rawPag.total_record) || 0,
          pageSize: Number(rawPag.page_size) || 24,
        },
      };
    },

    getDetail,
    getChapter,
  };

  return KomikProvider;
}
