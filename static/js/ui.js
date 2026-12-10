/*! Prénomix – socle commun : données, recherche, favoris, consentement. */
(function () {
  'use strict';
  try { var boot = JSON.parse(document.getElementById('px-boot').textContent); window.HC_ROOT = boot.root; window.HC_PREVIEW = !!boot.preview; window.HC_CFG = boot.cfg; } catch (e) {}
  var CFG = window.HC_CFG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var PX = window.PX = {};

  PX.ico = function (n, c) { return '<svg class="i ' + (c || '') + '" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; };
  PX.img = function (f) { return (window.HC_PREVIEW ? window.HC_ROOT + 'assets/img/' : '/assets/img/') + f; };
  PX.avatar = function (o) { var k = (o.g === 'f' || o.g === 'pf') ? 'fille' : (o.g === 'm' || o.g === 'pm') ? 'garcon' : 'mixte'; return PX.img('bebe-' + k + '-' + ((o.n % 3) + 1) + '.svg'); };
  PX.url = function (p) {
    p = String(p).replace(/^\//, '');
    if (window.HC_PREVIEW) { if (!p || /\/$/.test(p)) p += 'index.html'; return window.HC_ROOT + p; }
    return '/' + p;
  };
  PX.data = function (f) { return (window.HC_PREVIEW ? window.HC_ROOT + 'assets/data/' : '/assets/data/') + f; };
  PX.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  PX.norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); };
  PX.nb = function (n) { return Math.round(n).toLocaleString('fr-FR'); };
  PX.G = { f: ['Fille', 'girl'], m: ['Garçon', 'boy'], x: ['Mixte', 'mix'], pf: ['Plutôt fille', 'girl'], pm: ['Plutôt garçon', 'boy'] };
  PX.RA = { 'tres-courant': 'Très courant', courant: 'Courant', 'peu-courant': 'Peu courant', rare: 'Rare', 'tres-rare': 'Très rare', disparu: 'Quasi disparu' };
  PX.TR = { hausse: 'En hausse', baisse: 'En baisse', stable: 'Stable' };
  PX.blocks = function (label, size, pop) {
    var h = '';
    for (var i = 0; i < label.length; i++) h += label[i] === ' ' ? '<b class="sp"></b>' : '<b style="--i:' + i + '">' + PX.esc(label[i]) + '</b>';
    return '<span class="bw"><span class="blocks ' + (size || 'md') + ' pop" style="--n:' + label.length + '" aria-hidden="true">' + h + '</span></span>';
  };

  /* ---- jeu de données : chargé par balises <script>, donc compatible avec un fichier ouvert en local ---- */
  var store = {}, pend = {};
  window.PXD = function (k, v) { store[k] = v; if (pend[k]) { pend[k].res(v); } };
  PX.load = function (k) {
    if (store[k]) return Promise.resolve(store[k]);
    if (pend[k]) return pend[k].p;
    var o = {}; o.p = new Promise(function (res, rej) { o.res = res; o.rej = rej; }); pend[k] = o;
    var sc = document.createElement('script'); sc.src = PX.data(k + '.js'); sc.onerror = function () { delete pend[k]; o.rej(new Error('données indisponibles : ' + k)); }; document.head.appendChild(sc);
    return o.p;
  };
  var namesP = null;
  PX.names = function () {
    if (!namesP) namesP = PX.load('names').then(function (a) {
      var by = {};
      var out = a.map(function (r) {
        var o = { s: r[0], d: r[1], g: r[2], n: r[3], r: r[4], rr: r[5], ra: r[6], tr: r[7], st: r[8], i: r[9], len: r[10], sy: r[11], co: !!r[12], pk: r[13], fi: !!r[14], or: r[15] || '', nu: r[16], pg: !!r[17], k: PX.norm(r[1]) };
        by[o.s] = o; return o;
      });
      out.by = by; return out;
    });
    return namesP;
  };
  PX.pageUrl = function (o) { return o.pg ? PX.url('prenom/' + o.s + '/') : PX.url('nom/') + '?p=' + o.s; };
  PX.LV = { 'tres-courant': 5, courant: 4, 'peu-courant': 3, rare: 2, 'tres-rare': 1, disparu: 1 };
  /* vignette de prénom (même rendu que la macro ncard des pages) */
  PX.ncard = function (o, extra, nofav, badge) {
    var g = PX.G[o.g];
    return '<li class="ncard ' + g[1] + '"><span class="ni" aria-hidden="true">' + PX.esc(o.d.charAt(0)) + '</span><a class="nm" href="' + PX.pageUrl(o) + '">' + (badge || '') + PX.esc(o.d) + '</a><small>' + g[0] + (o.tr === 'hausse' ? ' · ↗' : o.tr === 'baisse' ? ' · ↘' : '') + '</small><span class="meter" title="' + PX.RA[o.ra] + '"><i style="--on:' + PX.LV[o.ra] + '"></i><em>' + PX.RA[o.ra] + '</em></span>' + (extra || '') +
      (nofav ? '' : '<button type="button" class="fav" data-fav="' + o.s + '" aria-pressed="false" aria-label="Ajouter ' + PX.esc(o.d) + ' aux favoris">' + PX.ico('heart') + '</button>') + '</li>';
  };
  PX.series = function (slug) {
    return PX.names().then(function (all) {
      var o = all.by[slug]; if (!o) return null;
      var k = /[A-Z]/.test(o.i) ? o.i.toLowerCase() : '_';
      return PX.load('series-' + k).then(function (m) { return m[slug] || null; });
    });
  };
  PX.years = function () { return PX.load('years'); };
  PX.ORI = { hebraique: 'Hébraïque', latine: 'Latine', grecque: 'Grecque', germanique: 'Germanique', celtique: 'Celtique', arabe: 'Arabe', anglaise: 'Anglo-saxonne', slave: 'Slave', italienne: 'Italienne', espagnole: 'Espagnole', scandinave: 'Scandinave', basque: 'Basque', japonaise: 'Japonaise', indienne: 'Indienne', persane: 'Persane' };

  /* ---- stockage local (espace personnel) ---- */
  PX.store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} PX.changed(); }
  };
  PX.hooks = []; PX.changed = function () { PX.hooks.forEach(function (f) { try { f(); } catch (e) {} }); };
  PX.KEYS = ['px:favs', 'px:lists', 'px:searches', 'px:quiz', 'px:game', 'px:duo', 'px:made', 'px:duel', 'px:archive'];
  PX.ALLKEYS = PX.KEYS.concat(['px:v', 'px:consent', 'pm:v', 'pm:s', 'px:acct', 'px:sync']);

  /* ---- favoris ---- */
  var FK = 'px:favs';
  PX.favs = function () { try { return JSON.parse(localStorage.getItem(FK) || '[]'); } catch (e) { return []; } };
  function saveFavs(a) { try { localStorage.setItem(FK, JSON.stringify(a.slice(0, 200))); } catch (e) {} paintFavs(); PX.changed(); }
  PX.toggleFav = function (s) { var a = PX.favs(), i = a.indexOf(s); if (i >= 0) a.splice(i, 1); else a.unshift(s); saveFavs(a); return i < 0; };
  function paintFavs() {
    var a = PX.favs();
    $$('[data-fav]').forEach(function (b) { var on = a.indexOf(b.getAttribute('data-fav')) >= 0; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (b.classList.contains('btn')) b.innerHTML = PX.ico('heart') + (on ? ' Dans mes favoris' : ' Ajouter aux favoris'); });
    var c = $('#fav-count'); if (c) { c.textContent = a.length; c.hidden = !a.length; }
  }
  PX.paintFavs = paintFavs;
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-fav]'); if (!b) return;
    e.preventDefault(); var on = PX.toggleFav(b.getAttribute('data-fav')); PX.toast(on ? 'Ajouté aux favoris (gardé sur cet appareil)' : 'Retiré des favoris'); if (on) PX.track('favori_ajoute');
  });
  PX.toast = function (t) {
    var d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 1800);
  };
  PX.confetti = function () {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var box = document.createElement('div'); box.className = 'confetti'; var cols = ['#ffc43d', '#ff7eb6', '#3fa7ff', '#20c997', '#ff6f61', '#a493ff'];
    for (var i = 0; i < 60; i++) { var p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % 6]; p.style.animationDelay = Math.random() * .6 + 's'; box.appendChild(p); }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 3000);
  };

  /* ---- champ de recherche avec suggestions ---- */
  function initFinder(box) {
    var input = $('input', box), ac = $('.ac', box), items = [], cur = -1;
    function close() { ac.hidden = true; input.setAttribute('aria-expanded', 'false'); cur = -1; }
    function show() {
      var q = PX.norm(input.value);
      if (!q) return close();
      PX.names().then(function (all) {
        var res = [], i;
        for (i = 0; i < all.length && res.length < 8; i++) if (all[i].k.indexOf(q) === 0) res.push(all[i]);
        for (i = 0; i < all.length && res.length < 8; i++) if (all[i].k.indexOf(q) > 0 && res.indexOf(all[i]) < 0) res.push(all[i]);
        items = res;
        ac.innerHTML = res.length ? res.map(function (o) { return '<a href="' + PX.pageUrl(o) + '" data-s="' + o.s + '"><span>' + PX.esc(o.d) + '</span><small>' + PX.G[o.g][0] + ' · ' + PX.nb(o.n) + '</small></a>'; }).join('') : '<a href="#" tabindex="-1"><span>Aucun prénom trouvé</span></a>';
        ac.hidden = false; input.setAttribute('aria-expanded', 'true');
      });
    }
    input.addEventListener('input', show);
    input.addEventListener('focus', function () { PX.names(); });
    input.addEventListener('keydown', function (e) {
      var links = $$('a', ac);
      if (e.key === 'ArrowDown') { e.preventDefault(); cur = Math.min(cur + 1, links.length - 1); links[cur] && links[cur].focus(); }
      else if (e.key === 'Enter' && items[0]) { e.preventDefault(); pick(items[cur >= 0 ? cur : 0]); }
      else if (e.key === 'Escape') close();
    });
    ac.addEventListener('keydown', function (e) {
      var links = $$('a', ac), i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); links[Math.min(i + 1, links.length - 1)].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); if (i <= 0) input.focus(); else links[i - 1].focus(); }
    });
    ac.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a || !a.getAttribute('data-s')) return;
      var o = items.filter(function (x) { return x.s === a.getAttribute('data-s'); })[0];
      if (box.hasAttribute('data-pick')) { e.preventDefault(); pick(o); }
    });
    function pick(o) {
      if (box.hasAttribute('data-pick')) { box.dispatchEvent(new CustomEvent('pick', { detail: o, bubbles: true })); input.value = ''; close(); }
      else location.href = PX.pageUrl(o);
    }
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) close(); });
  }
  $$('[data-finder]').forEach(initFinder);
  /* ---- menu et recherche en surimpression ---- */
  (function () {
    var menu = $('#menu'), ov = $('#search-ov'), ob = $('#open-menu'), last = null;
    function openM() { menu.hidden = false; ob.setAttribute('aria-expanded', 'true'); document.body.classList.add('lock'); last = document.activeElement; var f = $('a,button', menu.querySelector('.menu-grid')); if (f) f.focus(); }
    function closeM() { menu.hidden = true; ob.setAttribute('aria-expanded', 'false'); document.body.classList.remove('lock'); if (last) last.focus(); }
    function openS() { if (!menu.hidden) { menu.hidden = true; ob.setAttribute('aria-expanded', 'false'); } ov.hidden = false; document.body.classList.add('lock'); var i = $('input', ov); i.focus(); PX.names(); }
    function closeS() { ov.hidden = true; document.body.classList.remove('lock'); }
    ob.addEventListener('click', openM); $('#close-menu').addEventListener('click', closeM);
    $('#open-search').addEventListener('click', openS); $('#menu-search').addEventListener('click', openS); $('#close-search').addEventListener('click', closeS);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!menu.hidden) closeM(); if (!ov.hidden) closeS(); } });
    [menu, ov].forEach(function (el) { el.addEventListener('click', function (e) { if (e.target === el || e.target.classList.contains('menu-in') && false) { if (el === menu) closeM(); else closeS(); } }); });
  })();
  paintFavs();
  if ('serviceWorker' in navigator && !window.HC_PREVIEW && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(function () {});

  /* ---- mesure d'audience sans cookie ---- */
  function script(src, attrs) { var s = document.createElement('script'); s.async = true; s.src = src; Object.keys(attrs || {}).forEach(function (k) { s.setAttribute(k, attrs[k]); }); document.head.appendChild(s); }
  var A = CFG.audience || {}; try { if (localStorage.getItem('px:optout') === '1') A = {}; } catch (e) {}
  if (A.outil === 'goatcounter' && A.code) script('https://gc.zgo.at/count.js', { 'data-goatcounter': 'https://' + A.code + '.goatcounter.com/count' });
  if (A.outil === 'pm' && A.code && A.url && !window.HC_PREVIEW) script(A.url.replace(/\/+$/, '') + '/pm.js', { 'data-site': A.code });
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-aff]'); if (a) PX.track('affiliation_clic', { offre: a.getAttribute('data-aff'), page: location.pathname }); });
  /* événements de conversion (sans effet si l'outil n'est pas actif) */
  PX.track = function (n, p) { try { if (window.pm) window.pm(n, p); } catch (e) {} };
  if (A.outil === 'cloudflare' && A.token) script('https://static.cloudflareinsights.com/beacon.min.js', { 'data-cf-beacon': JSON.stringify({ token: A.token }), defer: '' });

  /* ---- publicité et consentement ---- */
  var P = CFG.pub || {};
  if (P.actif) {
    var KEY = 'px:consent', stored = null; try { stored = localStorage.getItem(KEY); } catch (e) {}
    var loadAds = function () {
      if (window.__ads) return; window.__ads = true;
      script('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(P.client), { crossorigin: 'anonymous' });
      $$('.ad[data-slot]').forEach(function (el) {
        var ins = document.createElement('ins'); ins.className = 'adsbygoogle'; ins.style.display = 'block';
        ins.setAttribute('data-ad-client', P.client); ins.setAttribute('data-ad-slot', el.getAttribute('data-slot')); ins.setAttribute('data-ad-format', 'auto'); ins.setAttribute('data-full-width-responsive', 'true');
        el.appendChild(ins); (window.adsbygoogle = window.adsbygoogle || []).push({});
      });
    };
    if (P.cmp === 'google' || stored === 'oui') loadAds();
    else if (stored !== 'non') {
      var b = document.createElement('div'); b.className = 'consent'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Choix sur les cookies publicitaires');
      b.innerHTML = '<div class="in"><p>Nous affichons de la publicité pour garder ce site gratuit. Elle utilise des cookies et des identifiants. Vous pouvez accepter ou refuser, et changer d’avis via « Gérer les cookies » en bas de page.</p><div class="btns"><button type="button" class="btn ghost" data-v="non">Tout refuser</button><button type="button" class="btn ghost" data-v="oui">Tout accepter</button></div></div>';
      document.body.appendChild(b);
      b.addEventListener('click', function (e) { var t = e.target.closest('button'); if (!t) return; try { localStorage.setItem(KEY, t.dataset.v); } catch (x) {} b.remove(); if (t.dataset.v === 'oui') loadAds(); });
    }
    var mc = $('#manage-cookies'); if (mc) mc.addEventListener('click', function (e) { e.preventDefault(); try { localStorage.removeItem(KEY); } catch (x) {} location.reload(); });
  }
})();
