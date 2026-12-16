import { NARZ_API_BASE } from "@/services/core/narzConfig";

export function proxyImage(originalUrl) {
  if (!originalUrl || typeof originalUrl !== "string") {
    return "https://placehold.co/800x1200/151226/ff6c9b?text=Image+Error";
  }

  const trimmed = originalUrl.trim();
  if (!trimmed) {
    return "https://placehold.co/800x1200/151226/ff6c9b?text=Image+Error";
  }

  // Signed proxy path dari Narz API -> tempelkan origin Worker, JANGAN potong query!
  if (trimmed.startsWith("/api/v1/comic/image")) {
    return `${NARZ_API_BASE}${trimmed}`;
  }

  // URL yang sudah punya signature atau lewat proxy -> biarkan utuh
  if (trimmed.includes("/api/v1/comic/image") || trimmed.includes("sig=")) {
    return trimmed;
  }

  return trimmed.split("?")[0];
}
