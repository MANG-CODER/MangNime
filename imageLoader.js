export default function animeImageLoader({ src, width, quality }) {
  // Domain yang tidak perlu/tidak cocok lewat wsrv.nl
  const bypassDomains = [
    "placehold.co",
    "giphy.com", // GIF animasi bakal freeze kalau dikonversi ke WebP statis
    "image.tmdb.org", // TMDB sudah punya endpoint ukuran /w500 sendiri
    "lh3.googleusercontent.com",
    "omcqdhcnlykcjpxbkwpl.supabase.co",
  ];

  // Aset lokal di /public
  if (!src || src.startsWith("/")) {
    return src;
  }

  const isBypass = bypassDomains.some((domain) => src.includes(domain));
  if (isBypass) {
    return src;
  }

  // Downscale + convert ke WebP via wsrv.nl (berlaku untuk poster anime & signed coverProxy komik)
  if (src.startsWith("http")) {
    const safeWidth = Math.min(Number(width) || 400, 768);
    const safeQuality = Number(quality) || 90;
    return `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=${safeWidth}&q=${safeQuality}&output=webp&we`;
  }

  return src;
}
