import { fetchText, parseSize, searchFetchers } from "../utils.js";
import { rssItems, rssTag } from "../rss.js";

// Nyaa - anime. c=1_0: mọi mục anime, sắp theo seeders
const BASE = "https://nyaa.si/?page=rss&c=1_0&f=0&s=seeders&o=desc";

export function parseFeed(xml) {
  return rssItems(xml)
    .map((item) => ({
      source: "Nyaa",
      title: rssTag(item, "title"),
      infoHash: rssTag(item, "nyaa:infoHash"),
      seeders: Number(rssTag(item, "nyaa:seeders")) || 0,
      leechers: Number(rssTag(item, "nyaa:leechers")) || 0,
      size: parseSize(rssTag(item, "nyaa:size")),
    }))
    .filter((t) => t.infoHash);
}

export async function search(query) {
  return parseFeed(await fetchText(`${BASE}&q=${encodeURIComponent(query)}`));
}

export const { fetchMovie, fetchSeries } = searchFetchers(search);
