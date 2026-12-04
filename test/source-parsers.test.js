import test from "node:test";
import assert from "node:assert/strict";
import { parseSize, searchFetchers } from "../lib/utils.js";
import { rssItems, rssTag } from "../lib/rss.js";
import { parseFeed as parseLime } from "../lib/sources/limetorrents.js";
import { parseFeed as parseNyaa } from "../lib/sources/nyaa.js";
import { parseMirrorHtml } from "../lib/sources/tpb.js";
import { parseStream } from "../lib/sources/torrentio.js";

const H = "224BF45881252643DFC2E71ABC7B2660A21C68C4";

test("parseSize: thập phân, nhị phân, rác", () => {
  assert.equal(parseSize("1.5 GB"), 1500000000);
  assert.equal(parseSize("400.8 MiB"), Math.round(400.8 * 1024 ** 2));
  assert.equal(parseSize("1.85 GiB"), Math.round(1.85 * 1024 ** 3));
  assert.equal(parseSize("512 B"), 512);
  assert.equal(parseSize(1234), 1234);
  assert.equal(parseSize("n/a"), 0);
  assert.equal(parseSize(undefined), 0);
});

test("rss: bóc CDATA, giải mã entity, feed rỗng", () => {
  const xml = "<rss><item><title>A &amp; B</title><d><![CDATA[x<br>y]]></d></item></rss>";
  const [item] = rssItems(xml);
  assert.equal(rssTag(item, "title"), "A & B");
  assert.equal(rssTag(item, "d"), "x<br>y");
  assert.equal(rssTag(item, "missing"), "");
  assert.deepEqual(rssItems("<html>blocked</html>"), []);
});

test("limetorrents: lấy hash từ enclosure, bỏ item thiếu hash", () => {
  const xml = `<item><title>Inception (2010) 1080p</title><size>10610350106</size><description>Seeds: 12 , Leechers 63</description><enclosure url="https://itorrents.net/torrent/${H}.torrent?title=x" /></item><item><title>no hash</title></item>`;
  assert.deepEqual(parseLime(xml), [
    { source: "LimeTorrents", title: "Inception (2010) 1080p", infoHash: H, seeders: 12, leechers: 63, size: 10610350106 },
  ]);
});

test("nyaa: đọc thẻ namespace nyaa:", () => {
  const xml = `<item><title>Frieren S01E05</title><nyaa:seeders>7</nyaa:seeders><nyaa:leechers>1</nyaa:leechers><nyaa:infoHash>${H}</nyaa:infoHash><nyaa:size>400.8 MiB</nyaa:size></item>`;
  const [t] = parseNyaa(xml);
  assert.equal(t.infoHash, H);
  assert.equal(t.seeders, 7);
  assert.equal(t.size, Math.round(400.8 * 1024 ** 2));
});

test("tpb mirror: đọc dòng bảng kết quả, trang lạ trả rỗng", () => {
  const html = `<tr>
<td class="vertTh"><a>Video</a></td>
<td><a href="/torrent/1/x" title="Details for Inception (2010) &amp; more">Inception</a></td>
<td><nobr><a href="magnet:?xt=urn:btih:${H}&dn=x" title="Download this torrent using magnet"></a></nobr></td>
<td align="right">1.85&nbsp;GiB</td>
<td align="right">774</td>
<td align="right">57</td>
</tr>`;
  assert.deepEqual(parseMirrorHtml(html), [
    { source: "TPB", title: "Inception (2010) & more", infoHash: H, size: Math.round(1.85 * 1024 ** 3), seeders: 774, leechers: 57 },
  ]);
  assert.deepEqual(parseMirrorHtml("<html>Just a moment...</html>"), []);
});

test("torrentio: tách seeds/size/provider, giữ fileIdx", () => {
  const t = parseStream({
    infoHash: H,
    fileIdx: 0,
    title: "GoT Season 1 pack\nGoT.S01E01.mkv\n👤 135 💾 9.52 GB ⚙️ Rutracker\n🇬🇧",
  });
  assert.equal(t.source, "Torrentio/Rutracker");
  assert.equal(t.title, "GoT Season 1 pack / GoT.S01E01.mkv");
  assert.equal(t.seeders, 135);
  assert.equal(t.size, 9520000000);
  assert.equal(t.fileIdx, 0);
  const bare = parseStream({ infoHash: H, title: "Just a title" });
  assert.equal(bare.source, "Torrentio");
  assert.equal(bare.seeders, 0);
  assert.equal(bare.fileIdx, undefined);
});

test("searchFetchers: lọc sai tập và sai phim", async () => {
  const { fetchMovie, fetchSeries } = searchFetchers(async () => [
    { title: "Game of Thrones S01E01 1080p" },
    { title: "Game of Thrones S01E02 1080p" },
    { title: "House of Cards S01E01 1080p" },
    { title: "Inception 2010 1080p" },
  ]);
  const eps = await fetchSeries({ name: "Game of Thrones" }, 1, 1);
  assert.deepEqual(eps.map((t) => t.title), ["Game of Thrones S01E01 1080p"]);
  const movies = await fetchMovie({ name: "Inception", year: 2010 });
  assert.deepEqual(movies.map((t) => t.title), ["Inception 2010 1080p"]);
});
