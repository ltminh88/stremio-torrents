import { fetchText, searchFetchers } from "../utils.js";
import { rssItems, rssTag } from "../rss.js";

const BASE = "https://www.limetorrents.lol/searchrss";

export function parseFeed(xml) {
  return rssItems(xml)
    .map((item) => {
      const hash = item.match(/\/torrent\/([0-9a-f]{40})\.torrent/i);
      const peers = rssTag(item, "description").match(/Seeds:\s*(\d+)\s*,\s*Leechers\s*(\d+)/i);
      return {
        source: "LimeTorrents",
        title: rssTag(item, "title"),
        infoHash: hash ? hash[1] : "",
        seeders: peers ? Number(peers[1]) : 0,
        leechers: peers ? Number(peers[2]) : 0,
        size: Number(rssTag(item, "size")) || 0,
      };
    })
    .filter((t) => t.infoHash);
}

export async function search(query) {
  // hay treo -> timeout ngắn, không retry để khỏi kéo chậm cả handler
  return parseFeed(await fetchText(`${BASE}/${encodeURIComponent(query)}/`, 6000, 0));
}

export const { fetchMovie, fetchSeries } = searchFetchers(search);
