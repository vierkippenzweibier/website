// Alles, was sich auf der Seite bewegt: Countdown, Player, Suche, Strichliste, Seitenwechsel ohne Tonabriss.
// Ohne JavaScript bleibt die Seite lesbar, nur Player und Suche fehlen dann.
(function () {
  'use strict';
  var ROOT = new URL('.', document.currentScript.src); // Wurzel der Seite, auch in der Vorschau richtig
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function fmt(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return (h ? h + ':' + pad(m) : m) + ':' + pad(s % 60);
  }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // ---------- Folgendaten ----------
  var eps = null, byNo = {};
  var ready = fetch(new URL('folgen.json', ROOT)).then(function (r) { return r.json(); }).then(function (d) {
    eps = d; d.forEach(function (e) { byNo[e.no] = e; });
    restore(); render();
    return d;
  }).catch(function () { return null; });

  // ---------- Hörposition merken (bleibt im Browser) ----------
  var KEY = '4k2b-hoeren';
  var mem = { last: null, t: {} };
  try { var m0 = JSON.parse(localStorage.getItem(KEY)); if (m0 && m0.t) mem = m0; } catch (e) { /* kein Speicher, dann eben ohne */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* egal */ } }
  function saved(no) { var e = byNo[no], t = mem.t[no] || 0; return e && t > 15 && t < e.d - 45 ? t : 0; }
  function done(no) { var e = byNo[no]; return !!e && (mem.t[no] || 0) >= e.d - 45; }

  // ---------- Ton ----------
  var audio = new Audio();
  audio.preload = 'none';
  var cur = null;      // aktuelle Folge
  var pending = null;  // Sprungziel, solange die Datei noch nicht bereit ist
  var failed = false;
  var SPEEDS = [1, 1.25, 1.5, 1.75, 2];
  var speed = 1;

  function pos() { return pending != null ? pending : audio.currentTime || 0; }
  function chapterAt(e, t) {
    var hit = -1;
    for (var i = 0; i < e.k.length; i++) if (t >= e.k[i][0]) hit = i;
    return hit;
  }
  function load(no) {
    if (cur && cur.no === no) return;
    keep();
    cur = byNo[no]; failed = false;
    audio.src = new URL(cur.a, ROOT).href;
    audio.defaultPlaybackRate = audio.playbackRate = speed; // sonst springt das Tempo bei jeder neuen Folge zurück
    pending = saved(no) || 0;
    mediaInfo();
  }
  function seek(t) {
    t = Math.max(0, Math.min(t, (cur ? cur.d : t) - 1));
    if (audio.readyState > 0) { pending = null; audio.currentTime = t; } else pending = t;
    render();
  }
  function start() { failed = false; var p = audio.play(); if (p && p.catch) p.catch(function (err) { if (err && err.name === 'NotSupportedError') { failed = true; render(); } }); }
  function play(no, t) {
    if (!byNo[no]) return ready.then(function (d) { if (d && byNo[no]) play(no, t); });
    var same = cur && cur.no === no;
    if (same && t == null) { if (audio.paused) start(); else audio.pause(); return; }
    load(no);
    if (t != null) seek(t);
    start(); render();
  }
  function keep() {
    if (!cur || (audio.readyState === 0 && !pending)) return;
    mem.t[cur.no] = Math.floor(pos()); mem.last = cur.no; save();
  }
  function restore() {
    if (cur || !mem.last || !saved(mem.last)) return;
    load(mem.last);
  }
  var lastKeep = 0;
  audio.addEventListener('loadedmetadata', function () { if (pending != null) { audio.currentTime = pending; pending = null; } });
  audio.addEventListener('timeupdate', function () { if (Date.now() - lastKeep > 5000) { lastKeep = Date.now(); keep(); } render(); });
  ['play', 'pause', 'waiting', 'playing', 'seeked'].forEach(function (n) { audio.addEventListener(n, function () { if (n === 'pause') keep(); render(); }); });
  audio.addEventListener('ended', function () { mem.t[cur.no] = cur.d; save(); render(); });
  audio.addEventListener('error', function () { failed = true; render(); });
  addEventListener('pagehide', keep);

  // Sperrbildschirm und Kopfhörertasten
  function mediaInfo() {
    if (!('mediaSession' in navigator) || !window.MediaMetadata || !cur) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: '#' + cur.no + ' ' + cur.h, artist: 'VIER KIPPEN ZWEI BIER',
      artwork: cur.c ? [{ src: new URL(cur.c.replace('-120.webp', '-720.webp'), ROOT).href, sizes: '720x720', type: 'image/webp' }] : [],
    });
  }
  if ('mediaSession' in navigator) {
    var ms = function (n, f) { try { navigator.mediaSession.setActionHandler(n, f); } catch (e) { /* kennt der Browser nicht */ } };
    ms('play', start); ms('pause', function () { audio.pause(); });
    ms('seekbackward', function () { seek(pos() - 15); }); ms('seekforward', function () { seek(pos() + 30); });
    ms('nexttrack', function () { hop(1); }); ms('previoustrack', function () { hop(-1); });
    ms('seekto', function (d) { seek(d.seekTime); });
  }
  function hop(dir) {
    if (!cur) return;
    var i = chapterAt(cur, pos()) + dir;
    if (cur.k[i]) seek(cur.k[i][0]); else seek(pos() + (dir > 0 ? 30 : -15));
  }

  // ---------- Mini-Player unten ----------
  var dock = el('section', 'dock'); dock.hidden = true; dock.setAttribute('aria-label', 'Player');
  dock.innerHTML = '<input class="bar dock-bar" type="range" min="0" max="1" step="1" value="0" aria-label="Position in der Folge">' +
    '<div class="dock-in"><button class="play" type="button" data-toggle><svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg></button>' +
    '<img alt="" width="56" height="56"><a class="dock-t"><b></b><span></span></a><span class="dock-time"></span>' +
    '<div class="p-btns"><button type="button" data-skip="-15" aria-label="15 Sekunden zurück">−15</button><button type="button" data-skip="30" aria-label="30 Sekunden vor">+30</button><button type="button" data-speed>1×</button></div>' +
    '<button class="dock-x" type="button" aria-label="Player schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.5" fill="none"/></svg></button></div>';
  document.body.appendChild(dock);
  var closed = false, bigVisible = false;
  $('.dock-x', dock).addEventListener('click', function () { audio.pause(); closed = true; render(); });

  // ---------- Anzeige: alles hängt am selben Stand ----------
  function text(n, t) { if (n && n.textContent !== t) n.textContent = t; }
  function setBar(bar, t, d) {
    if (bar.dataset.drag) return;
    bar.max = d; bar.value = t; bar.style.setProperty('--p', (d ? t / d * 100 : 0) + '%');
    bar.setAttribute('aria-valuetext', fmt(t) + ' von ' + fmt(d));
  }
  function render() {
    var on = !!cur && !audio.paused;
    if (on) closed = false;
    document.documentElement.classList.toggle('laeuft', on);

    $$('[data-player]').forEach(function (p) {
      var no = p.dataset.player, e = byNo[no];
      if (!e) return;
      var mine = cur && cur.no === no;
      var t = mine ? pos() : saved(no);
      var ch = e.k[chapterAt(e, t)];
      p.classList.toggle('is-on', !!mine && on);
      text($('[data-now]', p), mine && failed ? 'Die Datei lädt gerade nicht. Versuch es gleich nochmal oder hör auf Spotify weiter.' : ch ? ch[1] : e.h);
      text($('[data-cur]', p), fmt(t));
      setBar($('.bar', p), t, e.d);
      $('[data-toggle]', p).setAttribute('aria-label', (mine && on ? 'Pause' : 'Folge #' + no + ' abspielen'));
    });
    $$('[data-chapters]').forEach(function (c) {
      var mine = cur && cur.no === c.dataset.chapters && (on || pos() > 0), k = mine ? chapterAt(cur, pos()) : -1;
      $$('li', c).forEach(function (li, i) {
        li.classList.toggle('is-active', i === k);
        if (i === k) li.firstChild.setAttribute('aria-current', 'true'); else li.firstChild.removeAttribute('aria-current');
      });
    });
    $$('button[data-play]:not([data-t])').forEach(function (b) {
      var mine = !!cur && cur.no === b.dataset.play && on;
      b.classList.toggle('is-on', mine);
      var l = $('[data-play-label]', b);
      if (l) text(l, mine ? 'Läuft' : saved(b.dataset.play) ? 'Weiterhören' : 'Jetzt hören');
    });
    $$('[data-ep]').forEach(function (li) {
      var no = li.dataset.ep, e = byNo[no], n = $('[data-left]', li);
      if (!e || !n) return;
      var mine = cur && cur.no === no, t = mine ? pos() : saved(no);
      li.classList.toggle('is-current', !!mine && on);
      if (done(no)) text(n, 'Gehört'); else if (t > 15) text(n, 'noch ' + Math.max(1, Math.round((e.d - t) / 60)) + ' Min');
    });
    $$('[data-speed]').forEach(function (b) { text(b, String(speed).replace('.', ',') + '×'); b.setAttribute('aria-label', 'Geschwindigkeit, gerade ' + String(speed).replace('.', ',') + '-fach'); });

    // Mini-Player: da, sobald etwas läuft oder angefangen ist, und nur wenn der große gerade nicht zu sehen ist.
    var show = !!cur && !closed && (on || pos() > 0) && !bigVisible;
    if (dock.hidden === show) { dock.hidden = !show; document.documentElement.classList.toggle('mit-dock', show); }
    if (cur) {
      var kc = cur.k[chapterAt(cur, pos())];
      dock.classList.toggle('is-on', on);
      text($('.dock-t b', dock), '#' + cur.no + ' ' + cur.h);
      text($('.dock-t span', dock), failed ? 'Datei lädt gerade nicht' : (!on && pos() > 0 ? 'Weiter bei ' + fmt(pos()) + (kc ? ', ' : '') : '') + (kc ? kc[1] : ''));
      var href = new URL('folge/' + cur.no + '/' + (/\/index\.html$/.test(here.pathname) ? 'index.html' : ''), ROOT).href;
      var a = $('.dock-t', dock); if (a.href !== href) a.href = href;
      var im = $('img', dock), src = cur.c ? new URL(cur.c, ROOT).href : ''; im.hidden = !src; if (src && im.src !== src) im.src = src;
      text($('.dock-time', dock), fmt(pos()) + ' / ' + fmt(cur.d));
      setBar($('.dock-bar', dock), pos(), cur.d);
      $('[data-toggle]', dock).setAttribute('aria-label', on ? 'Pause' : 'Abspielen');
    }
  }

  // ---------- Klicks (gelten für jede Seite, auch nach einem Seitenwechsel) ----------
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b) return;
    var p = b.closest('[data-player]'), inDock = dock.contains(b);
    if (b.dataset.play) {
      play(b.dataset.play, b.dataset.t != null ? Number(b.dataset.t) : null);
    } else if ('toggle' in b.dataset) {
      if (inDock) { if (audio.paused) start(); else audio.pause(); } else play(p.dataset.player);
    } else if (b.dataset.skip) {
      if (p && (!cur || cur.no !== p.dataset.player)) { if (byNo[p.dataset.player]) { audio.pause(); load(p.dataset.player); } }
      if (cur) seek(pos() + Number(b.dataset.skip));
    } else if ('speed' in b.dataset) {
      speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
      audio.defaultPlaybackRate = audio.playbackRate = speed; render();
    } else if (b.dataset.share) {
      share(b);
    } else if ('random' in b.dataset) {
      ready.then(function (d) {
        if (!d) return;
        var pool = [];
        d.forEach(function (e) { e.k.forEach(function (k) { if (k[3] && !/shoutout/i.test(k[1])) pool.push([e, k]); }); });
        var hit = pool[Math.floor(Math.random() * pool.length)];
        play(hit[0].no, hit[1][0]);
        var info = $('[data-search-info]'); if (info) text(info, 'Eingeschenkt: „' + hit[1][1] + '“ aus Folge #' + hit[0].no + '.');
      });
    }
  });
  function onBar(ev) {
    var bar = ev.target; if (!bar.classList || !bar.classList.contains('bar')) return;
    var p = bar.closest('[data-player]'), t = Number(bar.value);
    if (ev.type === 'input') {
      bar.dataset.drag = '1'; bar.style.setProperty('--p', t / bar.max * 100 + '%');
      if (p) text($('[data-cur]', p), fmt(t));
      return;
    }
    delete bar.dataset.drag;
    if (p && (!cur || cur.no !== p.dataset.player)) { var was = !audio.paused; if (!byNo[p.dataset.player]) return; audio.pause(); load(p.dataset.player); seek(t); if (was) start(); return; }
    seek(t);
  }
  document.addEventListener('input', onBar); document.addEventListener('change', onBar);
  document.addEventListener('keydown', function (ev) {
    if (ev.target.classList && ev.target.classList.contains('bar') && /^Arrow(Left|Right)$/.test(ev.key)) {
      ev.preventDefault(); ev.target.value = Number(ev.target.value) + (ev.key === 'ArrowRight' ? 15 : -15);
      ev.target.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  // „Stelle teilen“: Link mit Zeitmarke, öffnet die Folge genau dort.
  function share(b) {
    var no = b.dataset.share, t = Math.floor(cur && cur.no === no ? pos() : saved(no));
    var url = 'https://vierkippenzweibier.de/folge/' + no + '/' + (t > 5 ? '#t=' + t : '');
    var say = function (x) { text(b, x); clearTimeout(b._t); b._t = setTimeout(function () { text(b, 'Stelle teilen'); }, 2400); };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: '#' + no + ' ' + (byNo[no] ? byNo[no].h : ''), url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { say(t > 5 ? 'Kopiert ab ' + fmt(t) : 'Link kopiert'); }, function () { say('Ging nicht'); });
    else say('Ging nicht');
  }

  // ---------- Countdown bis Donnerstag 0 Uhr deutscher Zeit ----------
  var bf = window.Intl && new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  var DAYS = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };
  function berlin(d) {
    var p = {}; bf.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    var h = Number(p.hour) % 24;
    return { wall: Date.UTC(+p.year, p.month - 1, +p.day, h, +p.minute, +p.second), day: DAYS[p.weekday], h: h };
  }
  function tick() {
    var box = $('[data-countdown]');
    if (!box || !bf) return;
    var b = berlin(new Date()), state;
    var fresh = Date.now() - Date.parse(box.dataset.latest) < 36 * 36e5; // liegt die neueste Folge hier wirklich schon vor?
    if (b.day === 4 && b.h < 18) state = fresh ? 'da' : 'woanders';
    else state = 'zaehlt';
    if (box.dataset.state !== state) {
      box.dataset.state = state; box.textContent = '';
      if (state === 'zaehlt') {
        box.appendChild(document.createTextNode('Jeden Donnerstag eine neue Folge. '));
        var l = el('span', 'cd-line', 'Die nächste in '); l.appendChild(el('b', 'cd')); box.appendChild(l);
      } else {
        var a = el('a', '', state === 'da' ? 'Jetzt hören' : 'Auf Spotify hören');
        a.href = state === 'da' ? new URL(/\/index\.html$/.test(here.pathname) ? 'index.html#folge' : '#folge', ROOT).href : box.dataset.spotify;
        box.appendChild(document.createTextNode(state === 'da' ? 'Folge #' + box.dataset.no + ' ist da. ' : 'Donnerstag, neue Folge. Hier kommt sie gleich. '));
        box.appendChild(a);
      }
    }
    if (state !== 'zaehlt') return;
    var t = new Date(b.wall);
    var target = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + ((4 - b.day + 7) % 7 || 7));
    var s = Math.max(0, Math.floor((target - b.wall) / 1000)), d = Math.floor(s / 86400);
    text($('.cd', box), (d ? d + (d === 1 ? ' Tag ' : ' Tagen ') : '') + pad(Math.floor(s % 86400 / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60));
  }

  // ---------- Suche und Rubriken-Filter ----------
  function norm(t) { return t.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'"); }
  function hitRow(e, k, words) {
    var li = el('li'), b = el('button'); b.type = 'button'; b.dataset.play = e.no; b.dataset.t = k ? k[0] : 0;
    b.appendChild(el('span', 'nr', e.no));
    var tx = el('span', 'hit-t');
    var title = k ? k[1].replace(/^(LR\s?\d+|letzte runde\s?\d*)\s*[:-]?\s*/i, '') || k[1] : e.h;
    var b1 = el('b'); mark(b1, title, words); tx.appendChild(b1);
    tx.appendChild(el('small', '', k ? '#' + e.no + ' ' + e.h : 'Ganze Folge' + (e.x ? ': ' + e.x : '')));
    b.appendChild(tx); b.appendChild(el('span', 't', k ? fmt(k[0]) : Math.round(e.d / 60) + ' Min'));
    li.appendChild(b); return li;
  }
  function mark(node, title, words) {
    var n = norm(title);
    if (!words || n.length !== title.length) { node.textContent = title; return; }
    var on = new Array(title.length).fill(false);
    words.forEach(function (w) { for (var i = n.indexOf(w); i > -1; i = n.indexOf(w, i + 1)) for (var j = 0; j < w.length; j++) on[i + j] = true; });
    for (var i = 0; i < title.length;) { var s = i, v = on[i]; while (i < title.length && on[i] === v) i++; node.appendChild(v ? el('mark', '', title.slice(s, i)) : document.createTextNode(title.slice(s, i))); }
  }
  function initSearch() {
    var form = $('[data-search]'); if (!form) return;
    var input = $('input', form), info = $('[data-search-info]'), hits = $('[data-hits]'), all = $('[data-all]'), chips = $$('[data-chip]');
    var intro = info.textContent, MAX = all ? 300 : 7, chip = '';
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    input.addEventListener('input', run);
    function run() {
      var q = norm(input.value.trim()), words = q.split(/\s+/).filter(Boolean);
      chips.forEach(function (c) { if (c.dataset.chip === chip) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
      if (!chip && q.length < 2) { hits.hidden = true; hits.textContent = ''; if (all) all.hidden = false; info.textContent = intro; return; }
      ready.then(function (d) {
        if (!d) { info.textContent = 'Die Suche lädt gerade nicht. Lad die Seite einmal neu.'; return; }
        var out = [], has = function (t) { t = norm(t); return words.every(function (w) { return t.indexOf(w) > -1; }); };
        d.forEach(function (e) {
          if (!chip && has(e.h + ' ' + e.x + ' ' + e.s)) out.push([e, null]);
          e.k.forEach(function (k) { if (k[3] && (!chip || k[2] === chip) && has(k[1])) out.push([e, k]); });
        });
        hits.textContent = '';
        out.slice(0, MAX).forEach(function (r) { hits.appendChild(hitRow(r[0], r[1], words)); });
        if (out.length > MAX) { var li = el('li', 'hit-more'), a = el('a', 'box', 'Alle ' + out.length + ' Treffer'); a.href = new URL('folgen/' + (/\/index\.html$/.test(here.pathname) ? 'index.html' : ''), ROOT).href; a.addEventListener('click', function () { handover = input.value; try { sessionStorage.setItem('4k2b-suche', input.value); } catch (x) { /* egal */ } }); li.appendChild(a); hits.appendChild(li); }
        hits.hidden = !out.length; if (all) all.hidden = true;
        info.textContent = out.length ? (out.length === 1 ? 'Ein Treffer.' : out.length + ' Treffer.') + ' Antippen, dann läuft die Stelle.' : 'Dazu haben wir noch nichts gesagt. Schreib uns, dann wird das eine Frage für die Letzte Runde.';
      });
    }
    function fromHash() {
      var h = decodeURIComponent(here.hash.slice(1));
      chip = chips.some(function (c) { return c.dataset.chip === h; }) ? h : ''; run();
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function (e) {
        e.preventDefault(); chip = c.dataset.chip; input.value = '';
        try { history.replaceState(history.state, '', chip ? '#' + chip : here.pathname); } catch (x) { /* Vorschau */ }
        run();
      });
    });
    var pre = handover; handover = '';
    try { pre = pre || sessionStorage.getItem('4k2b-suche'); sessionStorage.removeItem('4k2b-suche'); } catch (x) { /* egal */ }
    if (all && pre) { input.value = pre; run(); } else if (all) fromHash();
  }
  var handover = '';

  // ---------- Strichliste, Zahlen, Kasten ----------
  function initHome() {
    var nav = $('[data-striche]'), cap = $('[data-strich-cap]');
    if (nav) {
      var touched = null;
      var showCap = function (a) { $$('.is-hot', nav).forEach(function (x) { x.classList.remove('is-hot'); }); if (a) a.classList.add('is-hot'); text(cap, a ? a.dataset.cap : cap.dataset.default); };
      nav.addEventListener('pointerover', function (e) { var a = e.target.closest('a'); if (a && e.pointerType === 'mouse') showCap(a); });
      nav.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') showCap(null); });
      nav.addEventListener('focusin', function (e) { if (e.target.matches('a:focus-visible')) showCap(e.target); });
      // Am Handy zeigt der erste Tipp, welche Folge es ist, der zweite öffnet sie.
      nav.addEventListener('pointerdown', function (e) { nav._touch = e.pointerType !== 'mouse'; });
      nav.addEventListener('click', function (e) {
        var a = e.target.closest('a');
        if (a && nav._touch && touched !== a) { e.preventDefault(); e.stopPropagation(); touched = a; showCap(a); text(cap, a.dataset.cap + '. Nochmal tippen zum Öffnen.'); }
      });
    }
    var seen = [nav, $('.zahlen'), $('[data-kasten]')].filter(Boolean);
    if (still || !('IntersectionObserver' in window)) { seen.forEach(function (n) { n.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        io.unobserve(x.target); x.target.classList.add('in');
        $$('[data-count]', x.target).forEach(function (n) {
          var to = Number(n.dataset.count), t0 = performance.now();
          (function f(t) { var p = Math.max(0, Math.min(1, (t - t0) / 1500)); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('de-DE'); if (p < 1) requestAnimationFrame(f); })(t0);
        });
      });
    }, { threshold: .3 });
    seen.forEach(function (n) { io.observe(n); });
  }

  // ---------- Seite einrichten ----------
  var here = new URL(location.href), bigIO = null;
  function init() {
    if (matchMedia('(max-width: 760px)').matches) $$('.ch-acc').forEach(function (d) { d.open = false; });
    initSearch(); initHome(); tick();
    if (bigIO) bigIO.disconnect();
    bigVisible = false;
    var big = $('[data-player]');
    if (big && 'IntersectionObserver' in window) {
      bigIO = new IntersectionObserver(function (en) { bigVisible = en[0].isIntersecting && !!cur && cur.no === big.dataset.player; big._in = en[0].isIntersecting; render(); }, { threshold: .5 });
      bigIO.observe(big);
    }
    var m = here.hash.match(/^#t=(\d+)$/);
    if (m && big) ready.then(function () { // geteilte Stelle: bereitlegen, abspielen muss man selbst
      var no = big.dataset.player; if (!byNo[no] || (cur && !audio.paused)) return;
      load(no); seek(Number(m[1])); big.scrollIntoView({ block: 'center' }); 
    });
    render();
  }
  var render0 = render;
  render = function () { var big = $('[data-player]'); bigVisible = !!big && !!big._in && !!cur && cur.no === big.dataset.player; render0(); };

  // ---------- Seitenwechsel, ohne dass der Ton abreißt ----------
  // Greift nur, wenn gerade etwas läuft. Sonst macht der Browser das wie immer.
  function inside(u) { return u.origin === ROOT.origin && u.pathname.indexOf(ROOT.pathname) === 0 && /(\/|\.html)$/.test(u.pathname); }
  function swap(url, push) {
    var u = new URL(url);
    fetch(u.href.split('#')[0]).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (h) {
      var doc = new DOMParser().parseFromString(h, 'text/html'), neu = doc.getElementById('seite');
      if (!neu) throw 0;
      $$('[href],[src]', neu).forEach(function (n) { ['href', 'src'].forEach(function (a) { var v = n.getAttribute(a); if (v && v.charAt(0) !== '#') n.setAttribute(a, new URL(v, u).href); }); });
      $$('[srcset]', neu).forEach(function (n) { n.setAttribute('srcset', n.getAttribute('srcset').split(', ').map(function (p) { var x = p.split(' '); return new URL(x[0], u).href + ' ' + (x[1] || ''); }).join(', ')); });
      if (push) { try { history.replaceState({ y: scrollY }, ''); history.pushState({ y: 0 }, '', u.href); } catch (e) { /* Vorschau */ } }
      here = u; document.title = doc.title;
      document.getElementById('seite').replaceWith(neu);
      var goal = u.hash.length > 1 && !/=/.test(u.hash) && document.getElementById(decodeURIComponent(u.hash.slice(1)));
      if (goal) goal.scrollIntoView(); else scrollTo(0, push ? 0 : (history.state && history.state.y) || 0);
      init();
      var h1 = $('h1') || $('.logo'); if (h1 && push) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
    }).catch(function () { location.href = u.href; });
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('a[href]');
    if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || a.target) return;
    var u = new URL(a.href);
    if (!inside(u) || !cur || audio.paused) return;
    if (u.pathname === here.pathname && u.hash) {
      ev.preventDefault(); here = u; var g = document.getElementById(u.hash.slice(1));
      if (g) g.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); return;
    }
    ev.preventDefault(); swap(u.href, true);
  });
  addEventListener('popstate', function () {
    var u = new URL(location.href);
    if (u.pathname !== here.pathname) { if (audio.paused) location.reload(); else swap(u.href, false); } else here = u;
  });

  init();
  setInterval(tick, 1000);
})();
