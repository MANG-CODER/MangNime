"use client";

import { getResponseTTLSeconds, getMaxStaleSeconds } from "./ttl";

// v8: otomatis membersihkan cache lama di browser user + Auto-Sync _ep instan
const LS_PREFIX = "cf:v10:";
const OLD_LS_PREFIX = "cf:";
const MEM_MAX = 300;
const COOLDOWN_MS = 60_000;
const SYNC_COOLDOWN_MS = 3 * 60_000;

const mem = new Map();
const inflight = new Map();
const syncAttempts = new Map(); // `${url}|${refreshQuery}` -> cooldown exp
const cooldownUntil = { anime: 0, komik: 0 };

function hasItems(v) {
  if (Array.isArray(v)) return v.length > 0;
  if (v && typeof v === "object") {
    return Object.values(v).some((x) => Array.isArray(x) && x.length > 0);
  }
  return false;
}

const HOME_KEYS = [
  "ongoing_anime",
  "complete_anime",
  "latest",
  "popular",
  "ongoing",
  "completed",
  "recommended",
];

function isEmptyHome(res) {
  const d = res?.data;
  if (!d || typeof d !== "object" || Array.isArray(d)) return false;
  const present = HOME_KEYS.filter((k) => k in d);
  return present.length > 0 && present.every((k) => !hasItems(d[k]));
}

function isEmptyPayload(res) {
  if (!res || typeof res !== "object") return true;
  if (res.status === "error" || res.ok === false) return true;
  const d = res.data;
  if (d == null) return false;
  if (Array.isArray(d)) return d.length === 0;
  if (typeof d === "object") {
    if (Array.isArray(d.items)) return d.items.length === 0;
    return isEmptyHome(res);
  }
  return false;
}

let purged = false;
function purgeOldCacheOnce() {
  if (purged) return;
  purged = true;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && k.startsWith(OLD_LS_PREFIX) && !k.startsWith(LS_PREFIX)) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // abaikan
  }
}

function lsRead(url) {
  try {
    const raw = localStorage.getItem(LS_PREFIX + url);
    if (!raw) return null;
    const i = raw.indexOf("|");
    if (i === -1) return null;
    const meta = raw.slice(0, i);
    const data = JSON.parse(raw.slice(i + 1));
    if (meta.includes(":")) {
      const [exp, ts] = meta.split(":").map(Number);
      return { exp, ts, data };
    }
    const exp = Number(meta);
    return { exp, ts: exp, data };
  } catch {
    return null;
  }
}

function lsPrune() {
  try {
    const now = Date.now();
    const alive = [];
    let removed = 0;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith(OLD_LS_PREFIX) && !k.startsWith(LS_PREFIX)) {
        localStorage.removeItem(k);
        removed++;
        continue;
      }
      if (!k.startsWith(LS_PREFIX)) continue;
      const raw = localStorage.getItem(k) || "";
      const sep = raw.indexOf("|");
      const exp = Number((sep === -1 ? "" : raw.slice(0, sep)).split(":")[0]);
      if (!(exp > now)) {
        localStorage.removeItem(k);
        removed++;
      } else {
        alive.push([k, exp]);
      }
    }
    if (removed === 0) {
      alive.sort((a, b) => a[1] - b[1]);
      alive
        .slice(0, Math.ceil(alive.length * 0.25))
        .forEach(([k]) => localStorage.removeItem(k));
    }
  } catch {
    // abaikan
  }
}

function lsWrite(url, entry) {
  const value = `${entry.exp}:${entry.ts}|${JSON.stringify(entry.data)}`;
  try {
    localStorage.setItem(LS_PREFIX + url, value);
    return;
  } catch {
    // kemungkinan quota penuh
  }
  lsPrune();
  try {
    localStorage.setItem(LS_PREFIX + url, value);
  } catch {
    // cukup pakai memory
  }
}

function readEntry(url) {
  const m = mem.get(url);
  if (m) return m;
  const l = lsRead(url);
  if (l) memSet(url, l);
  return l;
}

function memSet(url, entry) {
  mem.delete(url);
  mem.set(url, entry);
  if (mem.size > MEM_MAX) mem.delete(mem.keys().next().value);
}

// ---------- rate limiter fair-use per user (hanya menghitung cache MISS ke upstream) ----------

const RL = {
  limit: 40,
  warnAt: 30,
  windowMs: 60_000,
  maxWaitMs: 15_000,
  buckets: {
    anime: { limit: 25, warnAt: 20 },
    komik: { limit: 40, warnAt: 30 },
  },
};
const BUCKETS = ["anime", "komik"];
const rlKey = (bucket) => `ms:rl:${bucket}`;
const rlMem = { anime: [], komik: [] };
const listeners = new Set();
let storageHooked = false;

function rlConfigFor(bucket) {
  const override = RL.buckets?.[bucket] || {};
  return {
    limit: override.limit ?? RL.limit,
    warnAt: override.warnAt ?? RL.warnAt,
    windowMs: override.windowMs ?? RL.windowMs,
    maxWaitMs: override.maxWaitMs ?? RL.maxWaitMs,
  };
}

export function configureRateLimit(opts = {}) {
  Object.assign(RL, opts);
  notify();
}

function isMeteredUrl(url) {
  try {
    const pathname = new URL(url, "http://localhost").pathname;
    // /anime/mirror & /anime/server/ tidak membebani Narz API
    return (
      pathname !== "/api/v1/anime/mirror" &&
      !pathname.includes("/anime/server/")
    );
  } catch {
    return true;
  }
}

export function bucketOf(url) {
  try {
    const pathname = new URL(url, "http://localhost").pathname;
    return pathname.includes("/comic") ? "komik" : "anime";
  } catch {
    return "anime";
  }
}

function notify() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // abaikan
    }
  });
}

export function subscribeRateLimit(fn) {
  listeners.add(fn);
  if (
    !storageHooked &&
    typeof window !== "undefined" &&
    window.addEventListener
  ) {
    storageHooked = true;
    window.addEventListener("storage", (e) => {
      if (!e.key || e.key.startsWith("ms:rl:")) notify();
    });
  }
  return () => listeners.delete(fn);
}

function rlRead(bucket, now) {
  const { windowMs } = rlConfigFor(bucket);
  let list = rlMem[bucket];
  try {
    const raw = localStorage.getItem(rlKey(bucket));
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) list = parsed;
  } catch {
    // pakai memory
  }
  return list.filter(
    (t) => typeof t === "number" && t <= now + 1000 && now - t < windowMs,
  );
}

function rlWrite(bucket, list) {
  rlMem[bucket] = list;
  try {
    localStorage.setItem(rlKey(bucket), JSON.stringify(list));
  } catch {
    // abaikan
  }
  notify();
}

function setCooldown(bucket, durationMs = COOLDOWN_MS) {
  cooldownUntil[bucket] = Math.max(
    cooldownUntil[bucket],
    Date.now() + durationMs,
  );
  notify();
}

export function getRateLimitUsage() {
  const now = Date.now();
  const out = {};
  for (const bucket of BUCKETS) {
    const cfg = rlConfigFor(bucket);
    const list = rlRead(bucket, now);
    const oldest = list.length ? Math.min(...list) : null;
    const newest = list.length ? Math.max(...list) : null;
    const sorted = [...list].sort((a, b) => a - b);
    const warn = list.length >= cfg.warnAt;
    out[bucket] = {
      used: list.length,
      limit: cfg.limit,
      windowMs: cfg.windowMs,
      limited: list.length >= cfg.limit,
      warnAt: cfg.warnAt,
      warn,
      calmInMs: warn
        ? Math.max(0, sorted[list.length - cfg.warnAt] + cfg.windowMs - now)
        : 0,
      nextSlotMs: oldest == null ? 0 : Math.max(0, oldest + cfg.windowMs - now),
      clearInMs: newest == null ? 0 : Math.max(0, newest + cfg.windowMs - now),
      cooldownMs: Math.max(0, cooldownUntil[bucket] - now),
    };
  }
  return out;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function acquireSlot(bucket) {
  const cfg = rlConfigFor(bucket);
  const startedAt = Date.now();
  for (;;) {
    const now = Date.now();
    const list = rlRead(bucket, now);
    if (list.length < cfg.limit) {
      list.push(now);
      rlWrite(bucket, list);
      return now;
    }
    const wait = Math.min(...list) + cfg.windowMs - now + 50;
    if (now - startedAt + wait > cfg.maxWaitMs) {
      const err = new Error("Batas request tercapai, coba lagi sebentar lagi");
      err.status = 429;
      err.rateLimited = true;
      err.retryAfterMs = wait;
      err.bucket = bucket;
      err.noRetry = true;
      throw err;
    }
    await sleep(wait);
  }
}

function refundSlot(bucket, slotTs) {
  if (!slotTs) return;
  const list = rlRead(bucket, Date.now());
  const idx = list.lastIndexOf(slotTs);
  if (idx !== -1) {
    list.splice(idx, 1);
    rlWrite(bucket, list);
  }
}

// ---------- request ----------

async function request(url, bucket, timeout, retries, cacheMode = "no-store") {
  let lastErr;
  const metered = isMeteredUrl(url);
  for (let attempt = 0; attempt <= retries; attempt++) {
    const slotTs = metered ? await acquireSlot(bucket) : null;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: cacheMode });

      const proxyCache = (res.headers.get("x-proxy-cache") || "").toUpperCase();
      if (
        proxyCache === "MEM-HIT" ||
        proxyCache === "EDGE-HIT" ||
        proxyCache === "STALE"
      ) {
        refundSlot(bucket, slotTs);
      }

      if (!res.ok) {
        let serverMsg = `HTTP ${res.status}`;
        try {
          const errBody = await res.json();
          if (errBody?.error) serverMsg = errBody.error;
        } catch {
          // bukan JSON
        }

        const err = new Error(serverMsg);
        err.status = res.status;
        if (res.status === 429) {
          const retrySec = parseInt(res.headers.get("retry-after"), 10);
          const retryMs =
            Number.isFinite(retrySec) && retrySec > 0
              ? retrySec * 1000
              : COOLDOWN_MS;
          if (metered) setCooldown(bucket, retryMs);
          err.rateLimited = true;
          err.retryAfterMs = retryMs;
          err.bucket = bucket;
        }
        if (res.status < 500) err.noRetry = true;
        throw err;
      }

      const data = await res.json();
      if (data == null) {
        const err = new Error("Respons kosong");
        err.noRetry = true;
        throw err;
      }
      return { data, isStale: proxyCache === "STALE" };
    } catch (err) {
      lastErr = err;
      if (err.noRetry || attempt === retries) break;
      await sleep(600 * (attempt + 1));
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr;
}

async function load(url, explicitTtl, timeout, retries, networkUrl = url) {
  const bucket = bucketOf(url);
  try {
    const cooldownLeft = isMeteredUrl(url) ? cooldownUntil[bucket] - Date.now() : 0;
    if (cooldownLeft > 0) {
      const err = new Error("Terlalu banyak request, coba lagi sebentar lagi");
      err.status = 429;
      err.rateLimited = true;
      err.retryAfterMs = cooldownLeft;
      err.bucket = bucket;
      throw err;
    }

    let result = await request(networkUrl, bucket, timeout, retries);
    let data = result.data;
    let isStaleFromWorker = result.isStale;

    if (isEmptyHome(data)) {
      try {
        const fresh = await request(networkUrl, bucket, timeout, 0, "reload");
        if (!isEmptyHome(fresh.data)) {
          data = fresh.data;
          isStaleFromWorker = fresh.isStale;
        }
      } catch {
        // pakai hasil pertama
      }
    }
    if (isEmptyHome(data)) {
      const err = new Error("Server penyedia mengembalikan data kosong");
      err.emptyUpstream = true;
      err.bucket = bucket;
      err.noRetry = true;
      throw err;
    }

    if (!isEmptyPayload(data)) {
      const now = Date.now();
      if (isStaleFromWorker) {
        memSet(url, { data, ts: now, exp: now + 20_000 });
      } else {
        const ttlSec =
          explicitTtl != null
            ? explicitTtl
            : getResponseTTLSeconds(url, data);
        const entry = { data, ts: now, exp: now + ttlSec * 1000 };
        memSet(url, entry);
        lsWrite(url, entry);
      }
    }
    return data;
  } catch (err) {
    const stale = readEntry(url);
    const maxStaleMs = getMaxStaleSeconds(url) * 1000;
    const staleOrigin = stale?.ts || stale?.exp || 0;
    const isStaleUsable =
      stale &&
      !isEmptyPayload(stale.data) &&
      Date.now() - staleOrigin <= maxStaleMs;
    if (isStaleUsable) return stale.data;
    throw err;
  }
}

export function clientFetch(
  url,
  { ttl, timeout = 12000, retries = 1, force = false, isStale, refreshQuery } = {},
) {
  purgeOldCacheOnce();
  const now = Date.now();
  const hit = force ? null : readEntry(url);
  const isEntryFresh = hit && hit.exp > now && !isEmptyPayload(hit.data);

  // Jika cache lokal tertinggal dari nomor episode di Card -> langsung sync (0 detik),
  // hanya dibatasi cooldown 3 menit per target episode yang sama agar tidak loop
  const syncKey = `${url}|${refreshQuery || ""}`;
  const syncBlockedUntil = syncAttempts.get(syncKey) || 0;
  const needsSync =
    Boolean(isStale) &&
    isEntryFresh &&
    isStale(hit.data) &&
    now >= syncBlockedUntil;

  if (isEntryFresh && !needsSync) {
    return Promise.resolve(hit.data);
  }

  if (needsSync) {
    syncAttempts.set(syncKey, now + SYNC_COOLDOWN_MS);
    if (syncAttempts.size > 300) {
      syncAttempts.delete(syncAttempts.keys().next().value);
    }
  }

  if (inflight.has(url)) return inflight.get(url);

  const networkUrl = refreshQuery
    ? `${url}${url.includes("?") ? "&" : "?"}${refreshQuery}`
    : url;

  const p = load(url, ttl ?? null, timeout, retries, networkUrl);
  inflight.set(url, p);
  p.finally(() => inflight.delete(url)).catch(() => {});
  return p;
}

export function clearUpstreamCache() {
  mem.clear();
  syncAttempts.clear();
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && (k.startsWith(LS_PREFIX) || k.startsWith(OLD_LS_PREFIX))) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // abaikan
  }
}