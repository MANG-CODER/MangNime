// Hanya host milik Otakudesu yang melarang iframe dari situs lain
export const NO_EMBED_HOSTS = ["desustream.com", "desustream.net"];

// Urutan prioritas server pengganti otomatis yang ramah iframe
export const PREFERRED_SERVERS = [
  "vidhide",
  "filedon",
  "mega",
  "pdrain",
  "streamwish",
  "filemoon",
];

// Hindari nama server bawaan Otakudesu saat auto-fallback
const SKIP_FALLBACK_NAMES = ["ondesu", "odstream", "desustream"];

export function safeHttpUrl(url) {
  try {
    const u = new URL(String(url));
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

export function hostOf(url) {
  try {
    return new URL(String(url)).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isNoEmbedHost(url) {
  const host = hostOf(url);
  return NO_EMBED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

export function canEmbed(url) {
  return Boolean(safeHttpUrl(url)) && !isNoEmbedHost(url);
}

/**
 * Kandidat server pengganti untuk auto-fallback ketika server default diblokir iframe.
 */
export function pickFallbackServers(qualities, max = 3) {
  const seen = new Set();
  const rows = [];

  for (const q of Array.isArray(qualities) ? qualities : []) {
    for (const s of Array.isArray(q?.serverList) ? q.serverList : []) {
      if (!s?.serverId || seen.has(s.serverId)) continue;
      if (String(s.serverId).startsWith("http") && !canEmbed(s.serverId)) {
        continue;
      }
      const lowerName = String(s.title || "").toLowerCase();
      if (SKIP_FALLBACK_NAMES.some((skip) => lowerName.includes(skip))) {
        continue;
      }
      seen.add(s.serverId);
      rows.push({
        serverId: s.serverId,
        title: s.label || `${s.title || "Server"} (${q?.title || ""})`.trim(),
        rawTitle: lowerName,
        quality: parseInt(q?.title, 10) || 0,
      });
    }
  }

  const rank = (r) => {
    const i = PREFERRED_SERVERS.findIndex((p) => r.rawTitle.includes(p));
    return i === -1 ? PREFERRED_SERVERS.length : i;
  };

  return rows
    .sort((a, b) => rank(a) - rank(b) || b.quality - a.quality)
    .slice(0, max);
}
