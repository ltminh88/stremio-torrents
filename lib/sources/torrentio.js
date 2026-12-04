import { fetchJson, parseSize } from "../utils.js";

// Torrentio làm nguồn thượng lưu: phủ TPB/1337x/RARBG/Rutracker...,
// kèm fileIdx nên phát đúng tập trong season pack.
const BASE = "https://torrentio.strem.fun/stream";
const MAX = 60;

export function parseStream(s) {
  const text = s.title || "";
  const lines = text.split("\n");
  const statIdx = lines.findIndex((l) => l.includes("👤"));
  const stat = statIdx >= 0 ? lines[statIdx] : "";
  const provider = stat.match(/⚙️\s*(.+)$/u)?.[1]?.trim();
  return {
    source: provider ? `Torrentio/${provider}` : "Torrentio",
    title: (statIdx >= 0 ? lines.slice(0, statIdx) : lines).join(" / ").trim(),
    infoHash: s.infoHash,
    fileIdx: Number.isInteger(s.fileIdx) ? s.fileIdx : undefined,
    seeders: Number(stat.match(/👤\s*(\d+)/u)?.[1]) || 0,
    leechers: 0,
    size: parseSize(stat.match(/💾\s*([\d.]+\s*[KMGT]i?B)/iu)?.[1]),
  };
}

async function fetchStreams(path) {
  const data = await fetchJson(`${BASE}/${path}.json`);
  return (data?.streams || [])
    .filter((s) => s.infoHash)
    .map(parseStream)
    .sort((a, b) => b.seeders - a.seeders)
    .slice(0, MAX);
}

export async function fetchMovie(meta) {
  return meta.imdbId ? fetchStreams(`movie/${meta.imdbId}`) : [];
}

export async function fetchSeries(meta, season, episode) {
  return meta.imdbId ? fetchStreams(`series/${meta.imdbId}:${season}:${episode}`) : [];
}
