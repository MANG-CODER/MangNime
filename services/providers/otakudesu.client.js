"use client";

import { clientFetch } from "../core/clientFetcher";
import { createOtakudesuProvider } from "./otakudesu.shared";

// Versi BROWSER: meneruskan opts (termasuk auto-sync _ep) ke clientFetch.
export const OtakudesuClient = createOtakudesuProvider(
  (url, opts) => clientFetch(url, opts),
  { strict: true },
);