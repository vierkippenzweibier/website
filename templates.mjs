// Alle HTML-Bausteine der Seite. Daten kommen aus build.mjs, Texte aus site.config.mjs.
import config from './site.config.mjs';

export const site = `https://${config.domain}/`;
const L = config.links;
const NAME = 'VIER KIPPEN ZWEI BIER';

// ---------- Helfer ----------
export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const date = (d) => d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
export const clock = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(x).padStart(2, '0');
};
const mins = (s) => `${Math.round(s / 60)} Min`;
const num = (n) => n.toLocaleString('de-DE');
export const slug = (e) => `folge/${e.no}/`;
// Längstes Wort im Titel. Daraus rechnet das CSS die Schriftgröße, damit nie ein Wort zerbricht.
const longest = (t = '') => Math.max(8, ...t.split(/[\s-]+/).map((w) => [...w].length));

const icon = {
  play: '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',
  pause: '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>',
};
const playPause = icon.play + icon.pause;

// ---------- Rahmen ----------
export function layout({ title, description, body, path = '', stage = '', ogImage = '', eps, V, hasPhoto, noindex = false }) {
  const url = `${site}${path}`;
  const latest = eps[0];
  const here = (p) => (path === p ? ' aria-current="page"' : '');
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
${ogImage ? `<meta property="og:image" content="${site}${ogImage}">
<meta name="twitter:card" content="summary">` : config.ogImage ? `<meta property="og:image" content="${site}${config.ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${NAME}, Podcast-Cover">
<meta name="twitter:card" content="summary_large_image">` : hasPhoto ? `<meta property="og:image" content="${site}${config.photo}">` : ''}
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="de_DE">
<meta name="theme-color" content="#ff3d17">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32.png">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="${NAME}" href="${config.feed}">
<link rel="preload" href="/fonts/anton.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${V.css}">
<script>document.documentElement.classList.add('js')</script>
<script src="/app.js?v=${V.js}" defer></script>
</head>
<body>
<div id="seite">
<a class="skip" href="#inhalt">Direkt zum Inhalt</a>
<div class="topbar"><div class="wrap" data-countdown data-latest="${latest.date.toISOString()}" data-no="${esc(latest.no)}" data-spotify="${esc(L.spotify)}">${esc(config.release)}</div></div>
<div class="buehne${stage ? '' : ' buehne-kurz'}">
<header class="head wrap">
<a class="logo" href="/">${NAME}</a>
<nav aria-label="Hauptmenü"><ul class="nav">
<li><a href="/#folge">Neue Folge</a></li>
<li><a href="/folgen/"${here('folgen/')}>Alle Folgen</a></li>
<li><a href="/#wir">Über uns</a></li>
<li><a href="/#kontakt">Kontakt</a></li>
</ul></nav>
</header>
${stage}
</div>
${body}
<footer class="site-foot"><div class="wrap foot">
<p class="foot-say">${esc(config.footer)}</p>
<nav class="foot-soc" aria-label="Hören und folgen"><a href="${L.spotify}">Spotify</a><a href="${L.apple}">Apple Podcasts</a>${L.youtube ? `<a href="${L.youtube}">YouTube</a>` : ''}<a href="${L.instagram}">Instagram</a><a href="${L.tiktok}">TikTok</a></nav>
<nav class="foot-legal" aria-label="Rechtliches"><a href="/impressum/">Impressum</a><a href="/datenschutz/">Datenschutz</a></nav>
</div>
<div class="wordmark" aria-hidden="true"><span>${NAME}</span></div>
</footer>
</div>
</body>
</html>
`;
}

// ---------- Bausteine ----------
const ticker = (items) => `<div class="ticker" aria-hidden="true"><div class="ticker-in">${Array(2).fill(`<span>${items.map((t) => `${esc(t)}<i>/</i>`).join('')}</span>`).join('')}</div></div>`;
const nr = (no) => `<span class="nr" aria-hidden="true">${esc(no)}</span>`;

const chapterList = (e) => e.chapters.map((c) => `<li><button type="button" data-play="${e.no}" data-t="${c.start}"><span class="t">${clock(c.start)}</span><span class="ct">${esc(c.title)}</span></button></li>`).join('\n');

function player(e) {
  // Kapitelmarken als Kerben im Zeitstrahl
  const ticks = e.chapters.filter((c) => c.start > 0 && c.start < e.duration)
    .map((c) => `<i style="left:${(c.start / e.duration * 100).toFixed(2)}%"></i>`).join('');
  return `<div class="player" data-player="${esc(e.no)}">
<button class="play" type="button" data-toggle aria-label="Folge #${esc(e.no)} abspielen">${playPause}</button>
<div class="track">
<p class="now" data-now>${esc(e.chapters.length ? e.chapters[0].title : e.hook)}</p>
<div class="bar-w"><div class="ticks" aria-hidden="true">${ticks}</div><input class="bar" type="range" min="0" max="${e.duration}" step="1" value="0" aria-label="Position in der Folge" aria-valuetext="0:00"></div>
<div class="times"><span data-cur>0:00</span><span data-dur>${clock(e.duration)}</span></div>
</div>
<div class="p-btns">
<button type="button" data-skip="-15" aria-label="15 Sekunden zurück">−15</button>
<button type="button" data-skip="30" aria-label="30 Sekunden vor">+30</button>
<button type="button" data-speed aria-label="Geschwindigkeit, gerade 1-fach">1×</button>
<button type="button" class="p-share" data-share="${esc(e.no)}">Stelle teilen</button>
</div>
</div>`;
}

const chapters = (e, h) => e.chapters.length ? `<details class="acc ch-acc" open data-chapters="${esc(e.no)}">
<summary><${h} class="ch-h">${e.chapters.length} Kapitel</${h}><span class="acc-i" aria-hidden="true"></span></summary>
<ol class="chapters">
${chapterList(e)}
</ol>
</details>` : '';

const cover = (e, eager) => e.coverFile ? `<div class="cover-wrap"><img class="cover" src="/${e.coverMid || e.coverFile}" alt="Cover von Folge #${esc(e.no)}" width="720" height="720" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}></div>` : '';

const epHead = (e, h, lede, eager, extra = '') => `<div class="ep-head">
<div class="ep-text">
<${h} class="ep-h" style="--w:${longest(e.hook)}"><span class="ep-no">#${esc(e.no)}</span> ${esc(e.hook)}</${h}>
${lede ? `<p class="lede">${esc(lede)}</p>` : ''}
${extra}
</div>
${cover(e, eager)}
</div>`;

const listenLinks = (e) => `<p class="ep-links"><a class="box" href="${esc(e.spotify || L.spotify)}">${e.spotify ? 'Folge auf Spotify' : 'Spotify'}</a><a class="box" href="${esc(L.apple)}">Apple Podcasts</a></p>`;

const episodeRow = (e, i) => `<li data-ep="${esc(e.no)}">
${nr(e.no)}
<div class="txt"><a class="eh" href="/${slug(e)}"><span class="sr">Folge ${esc(e.no)}: </span>${esc(e.hook)}</a>${e.things ? `<p class="et">${esc(e.things)}</p>` : ''}</div>
<span class="dt">${i === 0 ? '<b class="new">Neu</b> ' : ''}${date(e.date)}</span>
<span class="ln" data-left>${mins(e.duration)}</span>
<button class="go" type="button" data-play="${esc(e.no)}" aria-label="Folge #${esc(e.no)} hören">${playPause}</button>
</li>`;

const searchBox = (total, eps) => `<form class="such" role="search" data-search>
<label class="sr" for="such">Kapitel und Folgen durchsuchen</label>
<input id="such" type="search" placeholder="Döner, Icke Häßler, Tabaksteuer" autocomplete="off" enterkeyhint="search">
<button type="button" class="box box-voll" data-random>Schenk mir was ein</button>
</form>
<p class="such-info" data-search-info aria-live="polite">${num(total)} Kapitel aus ${eps.length} Folgen. Such was, oder lass dir irgendeins einschenken.</p>
<ol class="treffer" data-hits hidden></ol>`;

// ---------- Startseite ----------
export function home({ eps, ctx, photoSizes, brand, total, rubCount }) {
  const e = eps[0];
  const list = eps.slice(1, config.episodesOnStart + 1);
  const photo = ctx.hasPhoto
    ? `<img src="/${esc(config.photo)}" srcset="${photoSizes.map((s) => `/${esc(s.file)} ${s.w}w`).join(', ')}" sizes="(max-width: 760px) 100vw, min(100vw, 1280px)" alt="${esc(config.photoAlt)}" width="1708" height="1281" fetchpriority="high">`
    : '';
  const facts = [
    // Alles aus dem Feed. Kippen: 4 pro Folge und Kopf, Bier: 2 pro Folge und Kopf, zu zweit. „mindestens“, weil wir manchmal überziehen.
    [Math.round(eps.reduce((s, x) => s + x.duration, 0) / 60), 'Minuten am Sprungkasten'],
    [eps.length * 8, 'Kippen, mindestens'],
    [eps.length * 4, 'Bier, mindestens'],
  ];
  // Strichliste: älteste Folge zuerst, immer fünf im Bündel. Kleine Schwankungen, damit es nach Hand aussieht.
  const old = [...eps].reverse();
  const wob = (i, k) => (((i * 7919 + k * 104729) % 100) / 50 - 1).toFixed(2);
  const strokes = old.map((x, i) => `<a class="st${i % 5 === 4 ? ' st-q' : ''}${i === old.length - 1 ? ' st-neu' : ''}" href="/${slug(x)}" style="--i:${i};--r:${wob(i, 1)};--y:${wob(i, 2)}" data-cap="#${esc(x.no)} ${esc(x.hook)}" aria-label="Folge ${esc(x.no)}: ${esc(x.hook)}"></a>`);
  strokes.push(`<span class="st st-next${old.length % 5 === 4 ? ' st-q' : ''}" style="--i:${old.length};--r:0;--y:0" aria-hidden="true"></span>`);
  const bundles = [];
  for (let i = 0; i < strokes.length; i += 5) bundles.push(`<span class="bund">${strokes.slice(i, i + 5).join('')}</span>`);

  return layout({
    ...ctx, eps,
    title: config.metaTitle,
    description: config.metaDescription,
    stage: `<section class="hero" aria-label="Willkommen">
<ul class="listen wrap" aria-label="Hier hören und folgen">
<li><a class="btn" href="${L.spotify}"><small>Hören auf</small><span>Spotify</span></a></li>
<li><a class="btn" href="${L.apple}"><small>Hören auf</small><span>Apple Podcasts</span></a></li>
<li class="soc"><a class="btn" href="${L.instagram}"><small>Folgen auf</small><span>Instagram</span></a></li>
<li class="soc"><a class="btn" href="${L.tiktok}"><small>Folgen auf</small><span>TikTok</span></a></li>
</ul>
<div class="stage">
<div class="licht" aria-hidden="true"></div>
<figure class="photo">${photo}</figure>
<button class="st-ep" type="button" data-play="${esc(e.no)}" style="--w:${longest(e.hook)}">
<span class="st-ep-k">Neue Folge #${esc(e.no)}</span>
<span class="st-ep-h">${esc(e.hook)}</span>
<span class="st-ep-go"><span class="kreis">${playPause}</span><span data-play-label>Jetzt hören</span><span class="st-ep-l">${mins(e.duration)}</span></span>
</button>
<p class="claim">${esc(config.claim)}</p>
</div>
</section>`,
    body: `<main id="inhalt">
${ticker(config.ticker || [])}

<section id="folge" class="nf"><div class="wrap">
${epHead(e, 'h2', e.subtitle || e.things, false, `<p class="ep-links"><a class="box" href="/${slug(e)}">Zur Folge</a><a class="box" href="${esc(e.spotify || L.spotify)}">Auf Spotify hören</a></p>`)}
${player(e)}
${chapters(e, 'h3')}
</div></section>

<section class="deckel dark" aria-labelledby="deckel-h"><div class="wrap">
<h2 class="mid" id="deckel-h">Jede Woche.<br>Seit Folge eins.</h2>
<nav class="striche" aria-label="Alle Folgen als Strichliste" data-striche>${bundles.join('')}</nav>
<p class="strich-cap" data-strich-cap data-default="${eps.length} Striche, ${eps.length} Folgen. Der nächste kommt Donnerstag.">${eps.length} Striche, ${eps.length} Folgen. Der nächste kommt Donnerstag.</p>
<ul class="zahlen">
${facts.map(([n, t]) => `<li><b><span data-count="${n}">${num(n)}</span></b><span>${esc(t)}</span></li>`).join('\n')}
</ul>
</div></section>

<section id="suche" class="suche"><div class="wrap">
<h2 class="mid">Worüber haben wir eigentlich noch nicht geredet?</h2>
${searchBox(total, eps)}
</div></section>

<section id="folgen" class="tl"><div class="wrap">
<h2 class="giant">Letzte Folgen</h2>
<ul class="episodes">
${list.map((x, i) => episodeRow(x, i + 1)).join('\n')}
</ul>
<p class="more"><a class="box" href="/folgen/">Alle ${eps.length} Folgen</a></p>
</div></section>

<section id="wir" class="wir dark"><div class="wrap">
<div class="wir-grid">
<h2 class="giant">Über uns</h2>
<div class="about">${config.about.map((t) => `<p>${esc(t)}</p>`).join('\n')}</div>
</div>
<div class="kasten-w">
<h3 class="mid">Was immer im Kasten ist</h3>
<ul class="kasten" data-kasten>
<li class="polster" aria-hidden="true"></li>
${config.rubriken.map((r, i, a) => {
    const n = rubCount[r.key] || 0;
    const inner = `<span class="br-n">${esc(r.name)}</span><span class="br-t">${esc(r.text)}</span>${n ? `<span class="br-c">${n}×</span>` : ''}`;
    return `<li class="brett" style="--i:${i};--m:${a.length - 1 - i}">${n ? `<a href="/folgen/#${r.key}">${inner}</a>` : `<span class="br-x">${inner}</span>`}</li>`;
  }).join('\n')}
</ul>
</div>
${(config.press || []).map((a) => `<article class="press">
<figure class="press-img"><img src="/${esc(a.image)}" alt="${esc(a.imageAlt)}" width="970" height="546" loading="lazy"><figcaption>Foto: ${esc(a.photographer)} / ${esc(a.outlet)}</figcaption></figure>
<div class="press-txt">
<h3 class="press-h"><a href="${esc(a.url)}">${esc(a.title)}</a></h3>
<p>${esc(a.intro)}</p>
<p class="press-by">${esc(a.outletLong)}, ${esc(a.date)}. Text: ${a.authorUrl ? `<a href="${esc(a.authorUrl)}">${esc(a.author)}</a>` : esc(a.author)}</p>
<p><a class="box" href="${esc(a.url)}">Artikel auf bnn.de lesen</a></p>
</div>
</article>`).join('\n')}
</div></section>

<section id="faq" class="faqs"><div class="wrap faq-grid">
<div class="faq-l">
<h2 class="giant">Fragen?</h2>
<div id="kontakt" class="kontakt">
<p>${esc(config.contact.text)}</p>
<p class="ep-links"><a class="box box-voll" href="${esc(config.contact.dm)}">DM auf Instagram</a><a class="box" href="mailto:${esc(config.contact.mail)}">Mail schreiben</a></p>
<p class="mail">${esc(config.contact.mail)}</p>
</div>
</div>
<div class="faq">
${config.faq.map((f) => `<details class="acc faq-item">
<summary><h3 class="faq-q">${esc(f.q)}</h3><span class="acc-i" aria-hidden="true"></span></summary>
<div class="faq-a"><p>${f.a}</p></div>
</details>`).join('\n')}
</div>
</div></section>
<script type="application/ld+json">${json({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: config.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') } })),
    })}</script>
<script type="application/ld+json">${json(brand)}</script>
</main>`,
  });
}

// ---------- Folgenseite ----------
const isoDur = (s) => `PT${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}H` : ''}${Math.floor(s % 3600 / 60)}M${s % 60}S`;

export function episodePage({ e, i, eps, ctx, notes, desc }) {
  const newer = eps[i - 1], older = eps[i + 1];
  const chs = e.chapters.filter((c) => !/^(4K2B\s*)?(intro|outro)\b/i.test(c.title));
  const tick = chs.length >= 3 ? chs.map((c) => c.title) : (config.ticker || []);
  const full = `#${e.no} ${e.hook}${e.things ? `, ${e.things}` : ''}`;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'PodcastEpisode', '@id': `${site}${slug(e)}#episode`, url: `${site}${slug(e)}`,
        name: full, episodeNumber: Number(e.no) || undefined,
        datePublished: e.date.toISOString().slice(0, 10), description: desc, timeRequired: isoDur(e.duration),
        inLanguage: 'de-DE', ...(e.coverFile ? { image: `${site}${e.coverFile}` } : {}),
        associatedMedia: { '@type': 'MediaObject', contentUrl: e.audio },
        partOfSeries: { '@type': 'PodcastSeries', '@id': `${site}#podcast`, name: NAME, url: site },
        author: (config.people || []).map((name) => ({ '@type': 'Person', name })),
      },
      {
        '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: NAME, item: site },
          { '@type': 'ListItem', position: 2, name: 'Alle Folgen', item: `${site}folgen/` },
          { '@type': 'ListItem', position: 3, name: `#${e.no} ${e.hook}`, item: `${site}${slug(e)}` },
        ],
      },
    ],
  };
  const card = (x, dir) => x
    ? `<a class="pn-card pn-${dir}" href="/${slug(x)}"><span class="pn-dir">${dir === 'prev' ? 'Davor' : 'Danach'}</span><span class="pn-no" aria-hidden="true">#${esc(x.no)}</span><span class="pn-h">${esc(x.hook)}</span></a>`
    : `<span class="pn-card pn-empty pn-${dir}"><span class="pn-dir">${dir === 'next' ? 'Danach' : 'Davor'}</span><span class="pn-h">${dir === 'next' ? 'Kommt Donnerstag.' : 'Hier hat alles angefangen.'}</span></span>`;

  return layout({
    ...ctx, eps,
    title: `#${e.no} ${e.hook} | ${NAME}`,
    description: desc, path: slug(e), ogImage: e.coverFile || '',
    body: `<main id="inhalt">
${ticker(tick)}
<section class="nf ep-top"><div class="wrap">
<nav class="crumbs" aria-label="Brotkrumen"><a href="/folgen/">Alle Folgen</a> <span aria-hidden="true">/</span> <span aria-current="page">Folge ${esc(e.no)}</span></nav>
${epHead(e, 'h1', e.things, true, listenLinks(e))}
${player(e)}
${chapters(e, 'h2')}
</div></section>
${notes ? `<section class="notes-s"><div class="wrap notes-wrap">
<h2 class="notes-h" aria-label="Darum geht's"><span class="nh-a">Darum</span> <span class="nh-b">geht's</span></h2>
<div class="notes-grid">
<dl class="ep-facts">
<div><dt>Folge</dt><dd>${esc(e.no)}</dd></div>
<div><dt>Erschienen</dt><dd>${date(e.date)}</dd></div>
<div><dt>Länge</dt><dd>${mins(e.duration)}</dd></div>
<div><dt>Am Sprungkasten</dt><dd>${esc((config.people || []).join(' & '))}</dd></div>
</dl>
<div class="notes">${notes}</div>
</div>
</div></section>` : ''}
<nav class="pn dark" aria-label="Weitere Folgen"><div class="wrap">
<div class="pn-grid">${card(older, 'prev')}${card(newer, 'next')}</div>
</div></nav>
<script type="application/ld+json">${json(ld)}</script>
</main>`,
  });
}

// ---------- Archiv ----------
export function archivePage({ eps, ctx, total, rubCount }) {
  const chips = config.filter.filter((f) => rubCount[f.key]);
  return layout({
    ...ctx, eps,
    title: `Alle Folgen | ${NAME}`,
    description: `Alle ${eps.length} Folgen von ${NAME} mit ${num(total)} Kapiteln zum Durchsuchen und direkt Anhören. Till und Fritz über Rap, Clubkultur und Fußball.`,
    path: 'folgen/',
    stage: `<section class="arc-hero"><div class="wrap">
<h1 class="giant">Alle Folgen</h1>
${searchBox(total, eps).replace(/<ol class="treffer"[\s\S]*$/, '')}
<ul class="chips" data-chips aria-label="Nach Rubrik filtern">
<li><a href="#folgenliste" data-chip="" aria-current="true">Folgen <b>${eps.length}</b></a></li>
${chips.map((c) => `<li><a href="#${c.key}" data-chip="${c.key}">${esc(c.name)} <b>${rubCount[c.key]}</b></a></li>`).join('\n')}
</ul>
</div></section>`,
    body: `<main id="inhalt">
<section class="tl arc"><div class="wrap">
<ol class="treffer" data-hits hidden></ol>
<ul class="episodes" id="folgenliste" data-all>
${eps.map(episodeRow).join('\n')}
</ul>
</div></section>
</main>`,
  });
}

// ---------- 404 ----------
export const notFound = ({ eps, ctx }) => layout({
  ...ctx, eps, title: `Zu | ${NAME}`, description: 'Diese Seite gibt es nicht.', path: '404.html', noindex: true,
  stage: `<section class="arc-hero"><div class="wrap">
<h1 class="giant">Hier ist zu.</h1>
<p class="lede">Die Seite gibt's nicht, oder nicht mehr. Die Folgen sind alle noch da.</p>
<p class="ep-links"><a class="box box-voll" href="/folge/${esc(eps[0].no)}/">Neue Folge hören</a><a class="box" href="/folgen/">Alle Folgen</a></p>
</div></section>`,
  body: '<main id="inhalt"></main>',
});
