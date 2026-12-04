import { fetchJson, searchFetchers } from "../utils.js";

// TheRARBG - kế thừa kho RARBG, có JSON API, tìm được theo IMDB id
const BASE = "https://therarbg.to/get-posts";

export async function search(query) {
  const kw = encodeURIComponent(query.replace(/:/g, " "));
  const data = await fetchJson(`${BASE}/keywords:${kw}:order:-se:format:json/?format=json`);
  return (data?.results || [])
    .filter((t) => t.h)
    .map((t) => ({
      source: "TheRARBG",
      title: t.n,
      infoHash: t.h,
      seeders: Number(t.se) || 0,
      leechers: Number(t.le) || 0,
      size: Number(t.s) || 0,
      imdbId: t.i || undefined,
    }));
}

const byName = searchFetchers(search);

export async function fetchMovie(meta) {
  if (!meta.imdbId) return byName.fetchMovie(meta);
  const results = await search(meta.imdbId);
  return results.filter((t) => t.imdbId === meta.imdbId);
}

export const fetchSeries = byName.fetchSeries;
