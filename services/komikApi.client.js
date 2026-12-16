"use client";

import { clientFetch } from "./core/clientFetcher";
import * as cache from "./core/clientCache";
import { createKomikProvider, NARZ_COMIC_URL } from "./komikApi.shared";

export const KomikClient = createKomikProvider({
  fetchComic: (endpoint, ttl) =>
    clientFetch(`${NARZ_COMIC_URL}${endpoint}`, { ttl }),
  cache,
});
