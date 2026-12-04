import { fetchJson, fetchText, parseSize, searchFetchers } from "../utils.js";
import { decodeEntities } from "../rss.js";

const ZERO_HASH = "0".repeat(40);
// apibay chặn IP datacenter (403) -> lùi về mirror HTML
const MIRROR = "https://thepiratebay10.info";

async function searchApi(query) {
  const data = await fetchJson(`https://apibay.org/q.php?q=${encodeURIComponent(query)}&cat=0`, 10000, 0);
  if (!Array.isArray(data)) return [];
  return data
    .filter((t) => t.info_hash && t.info_hash !== ZERO_HASH)
    .map((t) => ({
      source: "TPB",
      title: t.name,
      infoHash: t.info_hash,
      seeders: Number(t.seeders) || 0,
      leechers: Number(t.leechers) || 0,
      size: Number(t.size) || 0,
    }));
}

export function parseMirrorHtml(html = "") {
  const rows = html.match(/<tr>\s*<td class="vertTh">[\s\S]*?<\/tr>/g) || [];
  return rows
    .map((row) => {
      const hash = row.match(/magnet:\?xt=urn:btih:([0-9a-f]{40})/i);
      const title = row.match(/title="Details for ([^"]*)"/);
      const cells = [...row.matchAll(/<td align="right">([^<]*)<\/td>/g)].map((m) => decodeEntities(m[1]));
      return {
        source: "TPB",
        title: title ? decodeEntities(title[1]) : "",
        infoHash: hash ? hash[1] : "",
        size: parseSize(cells[0]),
        seeders: Number(cells[1]) || 0,
        leechers: Number(cells[2]) || 0,
      };
    })
    .filter((t) => t.infoHash && t.title);
}

async function searchMirror(query) {
  return parseMirrorHtml(await fetchText(`${MIRROR}/search/${encodeURIComponent(query)}/1/99/0`));
}

export async function search(query) {
  try {
    return await searchApi(query);
  } catch {
    return searchMirror(query);
  }
}

export const { fetchMovie, fetchSeries } = searchFetchers(search);
