// Baut die Seite nach dist/. Folgen kommen aus dem Podigee-Feed.
// Lokal testen ohne Netz: FEED_FILE=feed.xml COVER_DIR=ordner node build.mjs (Cover als <Nummer>.jpg/.webp)
import { readFile, writeFile, mkdir, cp, rm, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import config from './site.config.mjs';
import { layout, home, episodePage, archivePage, notFound, slug, site } from './templates.mjs';

const OUT = 'dist';
// Versionsnummer aus dem Dateiinhalt, damit Browser neue CSS/JS sofort laden.
const ver = async (f) => createHash('sha1').update(await readFile(f)).digest('hex').slice(0, 8);
const V = { css: await ver('src/style.css'), js: await ver('src/app.js') };
const exists = (p) => access(p).then(() => true, () => false);

// ---------- Feed lesen ----------
async function loadFeed() {
  if (process.env.FEED_FILE) return readFile(process.env.FEED_FILE, 'utf8');
  const res = await fetch(config.feed, { headers: { 'user-agent': 'vierkippenzweibier.de site build' } });
  if (!res.ok) throw new Error(`Feed nicht erreichbar: ${res.status}`);
  return res.text();
}

const decode = (s = '') => s
  .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
  .replace(/&amp;/g, '&').trim();

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : '';
};
const attr = (xml, name, a) => {
  const m = xml.match(new RegExp(`<${name}\\s[^>]*?${a}="([^"]*)"`));
  return m ? decode(m[1]) : '';
};

function toSeconds(v) {
  if (!v) return 0;
  if (/^\d+$/.test(v)) return Number(v);
  return v.split(':').map(Number).reduce((a, b) => a * 60 + b, 0);
}

// "#38 – HOOK – Ding1, Ding2 & Ding3" bzw. alt "4K2B - EP19 - HOOK"
function splitTitle(title, epNo) {
  const t = title.trim();
  let m = t.match(/^#(\d+)\s*[–-]\s*(.+?)\s+[–-]\s+(.+)$/);
  if (m) return { no: m[1], hook: m[2], things: m[3] };
  m = t.match(/^4K2B\s*-\s*EP\s*(\d+)\s*-\s*(.+)$/i);
  if (m) return { no: String(Number(m[1])), hook: m[2], things: '' };
  return { no: epNo || '', hook: t, things: '' };
}

// Alte Folgen haben nur Platzhalter als Untertitel („Episode 12 von Vier Kippen Zwei Bier“). Die zeigen wir nicht.
const realSubtitle = (t) => (/^(Episode \d+\s*von|Die (erste|zweite) Folge von)/i.test(t) ? '' : t.replace(/^#\d+\s*[–-]\s*[^–]+[–-]\s*/, '').replace(/\s+/g, ' '));

function parse(xml) {
  const items = xml.split(/<item[\s>]/).slice(1).map((chunk) => chunk.split('</item>')[0]);
  return items.map((it) => {
    const title = tag(it, 'title');
    const t = splitTitle(title, tag(it, 'itunes:episode'));
    const chapters = [...it.matchAll(/<psc:chapter\s([^>]*?)\/?>/g)].map((m) => ({
      start: toSeconds((m[1].match(/start="([^"]*)"/) || [])[1]?.split('.')[0]),
      title: decode((m[1].match(/title="([^"]*)"/) || [])[1] || ''),
    })).filter((c) => c.title && !/^Kapitel\s*\d+$/i.test(c.title))
      .sort((a, b) => a.start - b.start)
      .filter((c, k, arr) => k === 0 || c.start !== arr[k - 1].start || c.title !== arr[k - 1].title);
    return {
      title,
      ...t,
      subtitle: realSubtitle(tag(it, 'itunes:subtitle')),
      date: new Date(tag(it, 'pubDate')),
      audio: attr(it, 'enclosure', 'url'),
      duration: toSeconds(tag(it, 'itunes:duration')),
      link: tag(it, 'link'),
      image: attr(it, 'itunes:image', 'href'),
      chapters,
      notes: (it.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/) || [])[1] || (it.match(/<description>([\s\S]*?)<\/description>/) || [])[1] || '',
    };
  }).filter((e) => e.audio).sort((a, b) => b.date - a.date);
}

// Sagt Google: Diese Domain, Spotify, Apple, Instagram und TikTok sind alle derselbe Podcast.
// Hilft, dass bei der Suche nach dem Namen die eigene Seite oben steht.
function brandData(eps) {
  const L = config.links;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite', '@id': `${site}#website`, url: site,
        name: 'VIER KIPPEN ZWEI BIER', alternateName: config.alternateNames || [], inLanguage: 'de-DE',
      },
      {
        '@type': 'PodcastSeries', '@id': `${site}#podcast`, url: site,
        name: 'VIER KIPPEN ZWEI BIER', alternateName: config.alternateNames || [],
        description: config.metaDescription, inLanguage: 'de-DE',
        ...(hasPhoto ? { image: `${site}${config.photo}` } : {}),
        webFeed: config.feed,
        author: (config.people || []).map((name) => ({ '@type': 'Person', name })),
        sameAs: [L.spotify, L.apple, L.youtube, L.instagram, L.tiktok, ...(config.sameAs || [])].filter(Boolean),
        numberOfEpisodes: eps.length,
      },
    ],
  };
}


// Spotify-Link pro Folge. Braucht SPOTIFY_CLIENT_ID und SPOTIFY_CLIENT_SECRET (GitHub-Secrets).
// Ohne Zugangsdaten oder wenn eine Folge (noch) nicht gefunden wird, führt der Link zur Show.
async function addSpotifyLinks(eps) {
  const id = process.env.SPOTIFY_CLIENT_ID, secret = process.env.SPOTIFY_CLIENT_SECRET;
  const show = ((config.links.spotify || '').match(/show\/([A-Za-z0-9]+)/) || [])[1];
  if (!id || !secret || !show || process.env.FEED_FILE) { console.log('Spotify: keine Zugangsdaten, Folgen verlinken auf die Show'); return; }
  try {
    const t = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    }).then((r) => r.json());
    if (!t.access_token) throw new Error('kein Token');
    const list = [];
    let url = `https://api.spotify.com/v1/shows/${show}/episodes?market=DE&limit=50`;
    while (url && list.length < 1000) {
      const r = await fetch(url, { headers: { Authorization: `Bearer ${t.access_token}` } });
      if (!r.ok) throw new Error(`Spotify antwortet ${r.status}`);
      const j = await r.json();
      list.push(...(j.items || []).filter(Boolean));
      url = j.next;
    }
    const norm = (x = '') => x.toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim();
    const num = (x = '') => { const m = x.match(/^#\s*(\d+)/) || x.match(/EP\s*(\d+)/i); return m ? Number(m[1]) : null; };
    let hit = 0;
    for (const e of eps) {
      const m = list.find((s) => (e.no && num(s.name) === Number(e.no)) || norm(s.name) === norm(e.title));
      if (m && m.external_urls && m.external_urls.spotify) { e.spotify = m.external_urls.spotify; hit++; }
    }
    console.log(`Spotify: ${hit} von ${eps.length} Folgen direkt verlinkt`);
  } catch (err) {
    console.log(`Spotify-Abgleich übersprungen (${err.message}), Folgen verlinken auf die Show`);
  }
}

let hasPhoto = false;
const photoSizes = [];

// Rubriken erkennen wir an den Kapitelnamen. Schlüssel wie in site.config.mjs (rubriken, filter).
const RUBRIK = [
  ['letzte-runde', /^(LR\s?\d|letzte runde)/i],
  ['dreiste-drei', /dreisten drei/i],
  ['1up', /^1UP/i],
  ['quickfire', /quickfire/i],
  ['flach-macht-krach', /^(flach macht krach|fmk)/i],
  ['kurioses', /^kuriosit/i],
  ['fussball', /ksc|f95|fortuna/i],
];
const rubrik = (t) => (RUBRIK.find(([, re]) => re.test(t)) || [''])[0];

// Shownotes aus dem Feed aufräumen: nur einfache Tags. Raus fliegt, was schon woanders auf der Seite steht:
// Zeitstempel-Listen (Kapitel), der Untertitel ganz oben und doppelte Links.
function cleanNotes(raw = '', subtitle = '') {
  if (!raw) return '';
  let h = raw.replace(/<!\[CDATA\[|\]\]>/g, '');
  if (!/<\w/.test(h)) h = decode(h); // manche Feeds liefern das HTML maskiert (&lt;p&gt;)
  const flat = (t) => decode(t.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const paras = h.split(/<\/p>\s*/i).map((p) => p.replace(/<p[^>]*>/gi, '')).filter((p) => p.trim());
  const out = [];
  const all = flat(h);
  for (const p of (paras.length ? paras : [h])) {
    const kept = p.split(/<br\s*\/?>|\n/i).map((l) => l.trim()).filter((l) => {
      const t = flat(l);
      if (!t || /^\d{1,2}:\d{2}(:\d{2})?\s/.test(t) || /^Kapitel(übersicht)?:?$/i.test(t)) return false;
      if (/^Episode \d+\s*von Vier Kippen Zwei Bier$/i.test(t) || /^#\d+ – .+ – /.test(t)) return false;
      // Zeile kommt weiter hinten nochmal vor: nur die ausführliche Stelle behalten
      return all.indexOf(t) === all.lastIndexOf(t) || !/^<a\s[^>]*>[^<]*<\/a>$/.test(l);
    });
    if (!kept.length) continue;
    out.push(kept.join('<br>')
      .replace(/<(?!\/?(strong|b|em|i|br|a)\b)[^>]*>/gi, '')
      .replace(/<a\s[^>]*?href="(https?:\/\/[^"]+)"[^>]*>/gi, '<a href="$1" rel="noopener">')
      .replace(/<a(?![^>]*href)[^>]*>/gi, '')
      .replace(/\*\*\s*([^*<]+?)\s*\*\*/g, ' <strong>$1</strong> ') // vergessenes Markdown
      .replace(/ {2,}/g, ' '));
  }
  // Untertitel als erste Zeile: eigener Absatz, oder ganz weg, wenn der Text danach wortgleich anfängt.
  if (subtitle && out.length) {
    const [first, ...rest] = out[0].split('<br>');
    if (flat(first) === subtitle) {
      if (rest.length) out[0] = rest.join('<br>'); else out.shift();
      if (!flat(out.join(' ')).includes(subtitle.slice(0, 60))) out.unshift(first);
    }
  }
  return out.map((p) => `<p>${p}</p>`).join('\n');
}
const plain = (h = '') => decode(h.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
// Kürzt an einer Wortgrenze, damit Google keinen halben Satz mitten im Wort bekommt.
const cut = (t, n = 155) => (t.length <= n ? t : `${t.slice(0, n).replace(/\s+\S*$/, '').replace(/[,.;:]$/, '')} …`);

// ---------- Bauen ----------
const xml = await loadFeed();
const eps = parse(xml);
await addSpotifyLinks(eps);
if (!eps.length) throw new Error('Keine Folgen im Feed gefunden');

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/fonts`, { recursive: true });
await cp('src/style.css', `${OUT}/style.css`);
await cp('src/app.js', `${OUT}/app.js`);
if (await exists('assets')) await cp('assets', `${OUT}/assets`, { recursive: true });
hasPhoto = await exists(config.photo);
// Kleinere Fassungen (venus-800.jpg, venus-1280.jpg) werden genutzt, wenn sie daneben liegen.
for (const w of [800, 1280]) {
  const file = config.photo.replace(/(\.\w+)$/, `-${w}$1`);
  if (await exists(file)) photoSizes.push({ file, w });
}
if (hasPhoto) photoSizes.push({ file: config.photo, w: 1708 });

const fonts = {
  'anton.woff2': 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2',
  'courier-prime-400.woff2': 'node_modules/@fontsource/courier-prime/files/courier-prime-latin-400-normal.woff2',
  'courier-prime-700.woff2': 'node_modules/@fontsource/courier-prime/files/courier-prime-latin-700-normal.woff2',
};
for (const [name, src] of Object.entries(fonts)) {
  if (await exists(src)) await cp(src, `${OUT}/fonts/${name}`);
  else console.warn(`Schrift fehlt (npm install vergessen?): ${src}`);
}

// Cover jeder Folge auf der Startseite (sonst das Podcast-Cover). Wird lokal gespeichert,
// damit Besucher nichts von Podigee laden, bevor sie auf Play drücken.
const showCover = attr(xml.split(/<item[\s>]/)[0], 'itunes:image', 'href');
await mkdir(`${OUT}/covers`, { recursive: true });
const fetched = new Map();
async function coverBytes(e, url) {
  if (process.env.COVER_DIR) {
    for (const x of ['jpg', 'png', 'webp']) if (await exists(`${process.env.COVER_DIR}/${e.no}.${x}`)) return readFile(`${process.env.COVER_DIR}/${e.no}.${x}`);
    return null;
  }
  if (!url || process.env.FEED_FILE) return null;
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status);
  return Buffer.from(await res.arrayBuffer());
}
for (const e of eps) {
  const url = e.image || showCover;
  if (fetched.has(url)) { Object.assign(e, fetched.get(url)); continue; }
  try {
    const buf = await coverBytes(e, url);
    if (!buf) continue;
    const base = `covers/${e.no || `x${fetched.size}`}`;
    const files = { coverFile: `${base}.jpg`, coverMid: `${base}-720.webp`, coverSmall: `${base}-120.webp` };
    // Original ist rund 350 KB groß. Für Link-Vorschauen als JPG, auf der Seite zwei kleine Fassungen.
    await sharp(buf).resize(1200, 1200, { withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/${files.coverFile}`);
    await sharp(buf).resize(720, 720).webp({ quality: 80 }).toFile(`${OUT}/${files.coverMid}`);
    await sharp(buf).resize(120, 120).webp({ quality: 78 }).toFile(`${OUT}/${files.coverSmall}`);
    fetched.set(url, files); Object.assign(e, files);
  } catch (err) { console.warn(`Cover #${e.no} nicht geladen:`, err.message); }
}

// Daten für Player und Suche. Wird einmal geladen und gilt auf jeder Seite.
const real = (c) => !/^(4K2B\s*)?(intro|out?ro|ourto)\b/i.test(c.title);
const rubCount = {};
let total = 0;
for (const e of eps) for (const c of e.chapters) {
  if (real(c)) total++;
  const r = rubrik(c.title);
  if (r) rubCount[r] = (rubCount[r] || 0) + 1;
}
await writeFile(`${OUT}/folgen.json`, JSON.stringify(eps.filter((e) => e.no).map((e) => ({
  no: e.no, h: e.hook, x: e.things || '', s: e.subtitle || '', a: e.audio, d: e.duration, c: e.coverSmall || '',
  k: e.chapters.map((c) => [c.start, c.title, rubrik(c.title), real(c) ? 1 : 0]),
}))));

const ctx = { V, hasPhoto };
await writeFile(`${OUT}/index.html`, home({ eps, ctx, photoSizes, brand: brandData(eps), total, rubCount }));
for (const [i, e] of eps.entries()) {
  if (!e.no) continue;
  const notes = cleanNotes(e.notes, e.subtitle);
  const desc = cut(e.subtitle || plain(notes) || `Folge #${e.no} von VIER KIPPEN ZWEI BIER.`);
  await mkdir(`${OUT}/${slug(e)}`, { recursive: true });
  await writeFile(`${OUT}/${slug(e)}index.html`, episodePage({ e, i, eps, ctx, notes, desc }));
}
await mkdir(`${OUT}/folgen`, { recursive: true });
await writeFile(`${OUT}/folgen/index.html`, archivePage({ eps, ctx, total, rubCount }));
await writeFile(`${OUT}/404.html`, notFound({ eps, ctx }));
for (const p of ['impressum', 'datenschutz']) {
  const src = await readFile(`pages/${p}.html`, 'utf8');
  const title = src.match(/<h1>(.*?)<\/h1>/)?.[1] || p;
  await mkdir(`${OUT}/${p}`, { recursive: true });
  await writeFile(`${OUT}/${p}/index.html`, layout({ ...ctx, eps, title: `${title} | VIER KIPPEN ZWEI BIER`, description: `${title} von VIER KIPPEN ZWEI BIER, dem Podcast von Till und Fritz.`, path: `${p}/`, body: `<main id="inhalt" class="wrap page">${src}</main>` }));
}
await cp('assets/icons/favicon.ico', `${OUT}/favicon.ico`);
await writeFile(`${OUT}/CNAME`, `${config.domain}\n`);
// Sitemap für Google. Startseite ändert sich mit jeder Folge, daher deren Datum.
const day = (d) => d.toISOString().slice(0, 10);
const pages = [
  { loc: '', lastmod: day(eps[0].date) },
  { loc: 'folgen/', lastmod: day(eps[0].date) },
  ...eps.filter((e) => e.no).map((e) => ({ loc: slug(e), lastmod: day(e.date) })),
  { loc: 'impressum/' },
  { loc: 'datenschutz/' },
];
await writeFile(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `<url><loc>https://${config.domain}/${p.loc}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
await writeFile(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: https://${config.domain}/sitemap.xml\n`);

console.log(`Fertig: ${eps.length} Folgen, neueste #${eps[0].no} ${eps[0].hook}${hasPhoto ? '' : ' (noch ohne Foto)'}, ${eps.filter((e) => e.coverFile).length} Cover`);
