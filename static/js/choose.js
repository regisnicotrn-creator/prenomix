(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var KEY = 'px:game', DUO = 'px:duo', S = PX.store.get(KEY, { liked: [], stars: [], seen: [] }), names = null, mode = 'duo', area = $('#game-area'), btns = $('#swipe-btns');
  var flt = { g: [], ra: [] }, deck = [], idx = 0, cur = null, duo = null, curCode = null, ans = [], hist = [], busy = false, total = 0, done = 0;
  var SIZES = [10, 20, 30, 50, 100, 150], SEC = 8;
  function mins(n) { var m = Math.max(1, Math.round(n * SEC / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : ''); }
  function progText(i, t) { return 'Prénom ' + i + ' sur ' + t + ' · encore environ ' + mins(Math.max(0, t - i + 1)); }
  S.liked = S.liked || []; S.stars = S.stars || []; S.seen = S.seen || [];
  function saveSolo() { PX.store.set(KEY, S); }
  /* ---------- encodage ---------- */
  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function bytes64(a) { var s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unbytes64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var r = atob(s), o = []; for (var i = 0; i < r.length; i++) o.push(r.charCodeAt(i)); return o; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* ---------- filtres communs ---------- */
  function pool(f) {
    return names.filter(function (o) {
      var g = f.g; if (g === 'f' && o.g !== 'f' && o.g !== 'pf') return false; if (g === 'm' && o.g !== 'm' && o.g !== 'pm') return false; if (g === 'x' && o.g !== 'x') return false;
      var ra = f.ra; if (ra === 'classique' ? (o.ra !== 'tres-courant' && o.ra !== 'courant') : ra === 'peu-courant' ? o.ra !== 'peu-courant' : ra === 'rare' ? ((o.ra !== 'rare' && o.ra !== 'tres-rare') || o.r < 50) : (o.ra === 'disparu' || o.ra === 'tres-rare' || o.ra === 'rare')) return false;
      if (f.i && o.i !== f.i) return false; if (f.c && (f.c === '1') !== o.co) return false; return o.n >= 300;
    });
  }
  function makeDeck(d) {
    var p = pool(d).sort(function (a, b) { return a.s < b.s ? -1 : 1; }), r = rng(d.seed);
    for (var i = p.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = p[i]; p[i] = p[j]; p[j] = t; }
    return p.slice(0, d.n);
  }
  /* ---------- cartes ---------- */
  var ND = null; PX.load('numerologie').then(function (d) { ND = d; });
  var GI = { f: 'girl', pf: 'girl', m: 'boy', pm: 'boy', x: 'mix' };
  function cardHtml(o) {
    var g = PX.G[o.g], nd = ND && ND[o.nu], ti = o.tr === 'hausse' ? ['up', 'En hausse'] : o.tr === 'baisse' ? ['down', 'En baisse'] : ['flat', 'Stable'];
    return '<div class="card ' + g[1] + '" id="card"><span class="stamp y">J’AIME</span><span class="stamp n">PASSE</span>' +
      '<div class="art"><span class="gtag">' + PX.ico(GI[o.g]) + g[0] + '</span><img src="' + PX.avatar(o) + '" alt="" width="154" height="154"></div>' +
      '<div class="body">' + PX.blocks(o.d, o.d.length > 9 ? 'md' : 'lg') +
      '<div class="facts-r"><span>' + PX.ico(ti[0]) + ti[1] + '</span><span>' + PX.ico('num') + 'Chiffre ' + o.nu + '</span>' + (nd ? '<span>' + PX.ico('gem') + PX.esc(nd.p) + '</span>' : '') + (o.or ? '<span>' + PX.ico('globe') + PX.esc(o.or.charAt(0).toUpperCase() + o.or.slice(1)) + '</span>' : '') + '<span>' + PX.RA[o.ra] + '</span></div>' +
      '<p class="muted num" style="margin:0;font-size:.92rem">' + PX.nb(o.n) + ' naissances depuis 1900 · sommet en ' + o.pk + '</p><a class="card-link" href="' + PX.pageUrl(o) + '" target="_blank" rel="noopener">' + PX.ico('book') + 'Voir la fiche<span class="sr-only"> (s’ouvre dans un nouvel onglet)</span></a></div></div>';
  }
  function next() {
    if (mode === 'duo') {
      if (idx >= deck.length) return endDuo();
      cur = deck[idx]; $('#duo-prog').hidden = false; $('#duo-prog').textContent = progText(idx + 1, deck.length);
    } else { cur = deck.shift(); if (cur) { $('#duo-prog').hidden = false; $('#duo-prog').textContent = progText(done + 1, total); } else $('#duo-prog').hidden = true; }
    $('#b-back').disabled = mode === 'duo' ? idx <= 0 : !hist.length;
    if (!cur) { area.innerHTML = '<div class="panel" style="text-align:center"><h2 style="margin:0 0 .5rem">Fin de la pile !</h2><p>Vous avez ' + S.liked.length + ' prénom(s) dans votre liste. Changez les réglages pour de nouvelles cartes, ou revoyez tous les prénoms.</p><p><button type="button" class="btn" id="again-solo">↺ Revoir tous les prénoms</button> ' + (hist.length ? '<button type="button" class="btn ghost" id="back-solo">' + PX.ico('undo') + ' Revenir au dernier prénom</button>' : '') + '</p></div>'; btns.hidden = true; var bs = $('#back-solo'); if (bs) bs.onclick = back; var ag = $('#again-solo'); if (ag) ag.onclick = function () { S.seen = []; saveSolo(); $('#g-start').click(); }; return; }
    area.innerHTML = '<div class="deck">' + cardHtml(cur) + '</div>'; btns.hidden = false; drag($('#card'));
  }
  function decide(kind) {
    if (!cur || busy) return; var el = $('#card'); busy = true;
    if (mode === 'solo') { hist.push({ o: cur, kind: kind, l: S.liked.indexOf(cur.s) >= 0, st: S.stars.indexOf(cur.s) >= 0 }); done++; }
    if (mode === 'duo') { ans[idx] = kind === 'no' ? 0 : kind === 'yes' ? 1 : 2; idx++; PX.store.set(DUO, { code: curCode, ans: ans, idx: idx }); }
    else { S.seen.push(cur.s); if (kind !== 'no') { if (S.liked.indexOf(cur.s) < 0) S.liked.push(cur.s); if (kind === 'star' && S.stars.indexOf(cur.s) < 0) S.stars.push(cur.s); } saveSolo(); renderList(); }
    if (el) { el.style.transition = 'transform .25s, opacity .25s'; el.style.transform = 'translateX(' + (kind === 'no' ? -140 : 140) + '%) rotate(' + (kind === 'no' ? -18 : 18) + 'deg)'; el.style.opacity = '0'; }
    cur = null; setTimeout(function () { busy = false; next(); }, 220);
  }
  var LBL = ['Je passe', 'J’aime', 'Coup de cœur'];
  function back() {
    if (busy) return;
    if (mode === 'duo') {
      if (idx <= 0) return; idx--; PX.store.set(DUO, { code: curCode, ans: ans, idx: idx }); cur = null; $('#duo-end').hidden = true; next();
      PX.toast('Votre choix précédent : ' + LBL[ans[idx] || 0] + '. Vous pouvez le changer.');
    } else {
      var h = hist.pop(); if (!h) return; var k = S.seen.lastIndexOf(h.o.s); if (k >= 0) S.seen.splice(k, 1);
      if (!h.l) S.liked = S.liked.filter(function (x) { return x !== h.o.s; }); if (!h.st) S.stars = S.stars.filter(function (x) { return x !== h.o.s; });
      saveSolo(); renderList(); if (cur) deck.unshift(cur); deck.unshift(h.o); done = Math.max(0, done - 1); cur = null; next();
      PX.toast('Votre choix précédent : ' + (h.kind === 'no' ? LBL[0] : h.kind === 'yes' ? LBL[1] : LBL[2]) + '. Vous pouvez le changer.');
    }
  }
  function drag(el) {
    var x0 = null, dx = 0, y = $('.stamp.y', el), n = $('.stamp.n', el);
    el.addEventListener('pointerdown', function (e) { if (e.target.closest('a, button')) return; x0 = e.clientX; el.setPointerCapture(e.pointerId); el.style.transition = 'none'; });
    el.addEventListener('pointermove', function (e) { if (x0 === null) return; dx = e.clientX - x0; el.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 18 + 'deg)'; y.style.opacity = Math.max(0, dx / 100); n.style.opacity = Math.max(0, -dx / 100); });
    el.addEventListener('pointerup', function () { if (x0 === null) return; var d = dx; x0 = null; dx = 0; if (d > 100) decide('yes'); else if (d < -100) decide('no'); else { el.style.transition = 'transform .2s'; el.style.transform = ''; y.style.opacity = n.style.opacity = 0; } });
  }
  $('#b-yes').addEventListener('click', function () { decide('yes'); }); $('#b-no').addEventListener('click', function () { decide('no'); }); $('#b-star').addEventListener('click', function () { decide('star'); }); $('#b-back').addEventListener('click', back);
  document.addEventListener('keydown', function (e) { if (!cur || /input|select|textarea/i.test(e.target.tagName)) return; if (e.key === 'ArrowRight') decide('yes'); if (e.key === 'ArrowLeft') decide('no'); if (e.key === 'ArrowUp') { e.preventDefault(); decide('star'); } if (e.key === 'ArrowDown') { e.preventDefault(); back(); } });
  /* ---------- réglages ---------- */
  (function () {
    var sel = $('#g-n'), hint = $('#g-n-hint');
    sel.innerHTML = SIZES.map(function (n) { return '<option value="' + n + '"' + (n === 30 ? ' selected' : '') + '>' + n + ' prénoms · environ ' + mins(n) + '</option>'; }).join('');
    function upd() { hint.textContent = 'En comptant environ ' + SEC + ' secondes par prénom. Vous pouvez arrêter quand vous voulez : vos choix sont gardés.'; }
    sel.addEventListener('change', upd); upd();
  })();
  $$('#game-filters .chips').forEach(function (grp) {
    grp.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var on = b.getAttribute('aria-pressed') === 'true'; $$('button', grp).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', on ? 'false' : 'true'); flt[grp.dataset.group] = on ? [] : [b.dataset.v]; });
  });
  function setMode(m) {
    mode = m; $$('#modes button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.m === m ? 'true' : 'false'); });
    $('#gf-title').textContent = m === 'duo' ? 'Créer une partie à deux' : 'Réglages du jeu'; $('#g-start').textContent = m === 'duo' ? 'Créer la partie' : 'Commencer';
    $('#solo-list').hidden = m !== 'solo'; $('#duo-share').hidden = true; $('#duo-end').hidden = true; $('#tool').hidden = false;
    area.innerHTML = ''; btns.hidden = true; cur = null; $('#duo-prog').hidden = true; if (m === 'solo') renderList();
  }
  $$('#modes button').forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.m); }); });
  function filtersNow() { return { g: flt.g[0] || '', ra: flt.ra[0] || '', i: $('#g-i').value, c: $('#g-c').value }; }
  $('#g-start').addEventListener('click', function () {
    if (mode === 'solo') {
      var f = filtersNow(); deck = pool(f).filter(function (o) { return S.seen.indexOf(o.s) < 0; });
      for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
      deck = deck.slice(0, +$('#g-n').value || 30); total = deck.length; done = 0; hist = []; busy = false; next(); area.scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
    }
    $('#duo-end').hidden = true; $('#common').innerHTML = ''; area.innerHTML = ''; btns.hidden = true;
    var d = filtersNow(); d.n = +$('#g-n').value; d.seed = Math.floor(Math.random() * 1e6); d.v = names.length;
    if (makeDeck(d).length < 10) { PX.toast('Trop peu de prénoms avec ces critères : élargissez-les'); return; }
    var code = b64(JSON.stringify(d)); history.replaceState(null, '', '#d=' + code);
    $('#share-link').value = location.origin + location.pathname + '#d=' + code; $('#duo-share').hidden = false; if (window.PX && PX.track) PX.track('partie_duo_creee'); startDuo(code, false);
    $('#duo-share').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  $('#copy-link').addEventListener('click', function () { copy($('#share-link').value, 'Lien copié : envoyez-le à votre partenaire'); });
  $('#play-now').addEventListener('click', function () { startDuo(curCode, true); area.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  var MSG = {
    invite: ['Choisissons le prénom de notre bébé', 'Je te propose un petit jeu pour choisir un prénom : chacun joue de son côté, et on découvre à la fin nos coups de cœur en commun. Ouvre ce lien :'],
    result: ['Notre partie de prénoms : mon résultat', 'J’ai fini notre partie de prénoms. Quand tu auras fini la même partie, ouvre ce lien pour voir nos prénoms en commun :']
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-share]'); if (!b) return;
    var what = b.dataset.for, url = what === 'invite' ? $('#share-link').value : $('#my-code').value, m = MSG[what]; if (!url) return;
    if (b.dataset.share === 'sms') location.href = 'sms:?&body=' + encodeURIComponent(m[1] + '\n' + url);
    else if (b.dataset.share === 'mail') location.href = 'mailto:?subject=' + encodeURIComponent(m[0]) + '&body=' + encodeURIComponent(m[1] + '\n\n' + url);
    else if (navigator.share) navigator.share({ title: m[0], text: m[1], url: url }).catch(function () {});
    if (window.PX && PX.track) PX.track('partage_' + b.dataset.share);
  });
  if (!navigator.share) $$('[data-share="native"]').forEach(function (x) { x.hidden = true; });
  function copy(t, msg) { if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { PX.toast(msg); }); else PX.toast(t); }
  /* ---------- partie à deux ---------- */
  function startDuo(code, play) {
    var d; try { d = JSON.parse(unb64(code)); } catch (e) { PX.toast('Lien de partie non reconnu'); return false; }
    curCode = code; deck = makeDeck(d);
    var saved = PX.store.get(DUO, null); if (saved && saved.code === code) { ans = saved.ans || []; idx = saved.idx || 0; } else { ans = []; idx = 0; PX.store.set(DUO, { code: code, ans: [], idx: 0 }); }
    if (d.v && d.v !== names.length) PX.toast('Le site a été mis à jour depuis la création de cette partie : demandez un nouveau lien si les prénoms diffèrent.');
    if (idx >= deck.length) { endDuo(); return true; }
    if (play) { $('#duo-share').hidden = true; $('#duo-end').hidden = true; next(); }
    return true;
  }
  function myCode() { var b = []; for (var i = 0; i < deck.length; i += 4) { var v = 0; for (var k = 0; k < 4; k++) v |= (ans[i + k] || 0) << (k * 2); b.push(v); } return curCode + '.' + bytes64(b); }
  function endDuo() {
    btns.hidden = true; area.innerHTML = '<div class="panel" style="text-align:center"><h2 style="margin:0">Bravo, c’est terminé !</h2><p style="margin:.6rem 0 0"><button type="button" class="btn ghost small" id="back-end">' + PX.ico('undo') + ' Revenir au dernier prénom</button></p></div>'; var be = $('#back-end'); if (be) be.onclick = back; $('#duo-prog').hidden = true; $('#duo-share').hidden = true;
    $('#my-code').value = location.origin + location.pathname + '#r=' + myCode(); $('#duo-end').hidden = false; $('#duo-end').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#replay').addEventListener('click', function () { ans = []; idx = 0; PX.store.set(DUO, { code: curCode, ans: [], idx: 0 }); $('#duo-end').hidden = true; $('#common').innerHTML = ''; next(); area.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#newgame').addEventListener('click', function () { PX.store.set(DUO, null); curCode = null; history.replaceState(null, '', location.pathname); $('#duo-end').hidden = true; $('#common').innerHTML = ''; area.innerHTML = ''; btns.hidden = true; $('#duo-prog').hidden = true; $('#duo-join').hidden = true; $('#tool').hidden = false; $('#game-filters').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  $('#solo-reset').addEventListener('click', function () { if (!confirm('Effacer votre liste et revoir tous les prénoms ?')) return; S = { liked: [], stars: [], seen: [] }; saveSolo(); renderList(); area.innerHTML = ''; btns.hidden = true; PX.toast('Remis à zéro'); });
  $('#copy-code').addEventListener('click', function () { copy($('#my-code').value, 'Code copié : envoyez-le à votre partenaire'); });
  $('#reveal').addEventListener('click', function () { reveal($('#other-code').value); });
  function reveal(txt) {
    var out = $('#common'), m = String(txt).match(/(?:#r=|^)([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/);
    if (!m) { out.innerHTML = '<p>Code non reconnu. Collez le code ou le lien reçu en entier.</p>'; return; }
    if (m[1] !== curCode) { out.innerHTML = '<p><b>Ce code vient d’une autre partie.</b> Vous devez jouer tous les deux avec le même lien de partie.</p>'; return; }
    var b = unbytes64(m[2]), other = []; for (var i = 0; i < deck.length; i++) other[i] = (b[i >> 2] >> ((i % 4) * 2)) & 3;
    var match = [], stars = [], myY = 0, thY = 0;
    deck.forEach(function (o, i) { var a = ans[i] || 0, t = other[i] || 0; if (a) myY++; if (t) thY++; if (a && t) { match.push(o); if (a === 2 && t === 2) stars.push(o.s); } });
    var uni = 0; deck.forEach(function (o, i) { if ((ans[i] || 0) || (other[i] || 0)) uni++; });
    var pct = uni ? Math.round(match.length / uni * 100) : 0;
    PX.store.set('px:duo', { code: curCode, ans: ans, idx: idx, match: match.map(function (o) { return o.s; }), pct: pct });
    if (!match.length) { out.innerHTML = '<h3 style="margin-top:0">Aucun prénom en commun cette fois</h3><p>Vous avez aimé ' + myY + ' prénoms, votre partenaire ' + thY + ', mais aucun n’est le même. Lancez une nouvelle partie avec d’autres critères (popularité différente, autre initiale).</p>'; return; }
    out.innerHTML = '<h3 style="margin-top:0">' + match.length + ' prénom' + (match.length > 1 ? 's' : '') + ' en commun · accord ' + pct + ' %</h3><ul class="namegrid">' + match.map(function (o) { return PX.ncard(o, '', false, stars.indexOf(o.s) >= 0 ? '★★ ' : ''); }).join('') + '</ul>' +
      (stars.length ? '<p>★★ = coup de cœur pour vous deux.</p>' : '') + '<p><a class="btn small" href="' + PX.url('comparer/') + '?n=' + match.slice(0, 5).map(function (o) { return o.s; }).join(',') + '">Comparer leurs courbes</a> <a class="btn ghost small" href="' + PX.url('mon-espace/') + '#res">Voir dans Mon espace</a></p>';
    PX.paintFavs(); PX.confetti();
  }
  /* ---------- mode seul ---------- */
  function renderList() {
    var ul = $('#my-list'); if (!names) return;
    ul.innerHTML = S.liked.map(function (s) { var o = names.by[s]; return o ? PX.ncard(o, '<button type="button" class="fav" data-unlike="' + s + '" aria-label="Retirer ' + PX.esc(o.d) + '">' + PX.ico('x') + '</button>', true, S.stars.indexOf(s) >= 0 ? '★ ' : '') : ''; }).join('');
    $('#my-empty').hidden = !!S.liked.length; $('#duel-box').hidden = S.liked.length < 2;
  }
  $('#my-list').addEventListener('click', function (e) { var b = e.target.closest('[data-unlike]'); if (!b) return; var s = b.dataset.unlike; S.liked = S.liked.filter(function (x) { return x !== s; }); S.stars = S.stars.filter(function (x) { return x !== s; }); saveSolo(); renderList(); });
  /* ---------- duel (mode seul) ---------- */
  var duel = null;
  function duelBtn(o) { return '<button type="button" data-pick="' + o.s + '"><img src="' + PX.avatar(o) + '" alt="" width="102" height="102"><b>' + PX.esc(o.d) + '</b><small class="muted">' + PX.G[o.g][0] + '</small></button>'; }
  function duelNext() {
    var box = $('#duel-area');
    if (duel.q.length === 0) { if (duel.next.length === 1) { duelEnd(duel.next[0]); return; } duel.q = duel.next; duel.next = []; duel.round++; }
    if (duel.q.length === 1) { duel.next.push(duel.q.shift()); return duelNext(); }
    var a = duel.q.shift(), b = duel.q.shift(); duel.cur = [a, b];
    box.innerHTML = '<p class="muted" style="text-align:center;margin:0">Manche ' + duel.round + ' · ' + (duel.q.length / 2 + duel.next.length + 1 | 0) + ' duel(s) restant(s) au maximum</p><div class="duel">' + duelBtn(a) + '<span class="vs">contre</span>' + duelBtn(b) + '</div>';
  }
  function duelEnd(o) {
    $('#duel-area').innerHTML = '<div style="text-align:center"><h3 style="margin:.2rem 0">Votre gagnant</h3><img src="' + PX.avatar(o) + '" alt="" width="120" height="120" style="border-radius:50%"><div style="margin:.4rem 0">' + PX.blocks(o.d, 'lg') + '</div><p><a class="btn small" href="' + PX.pageUrl(o) + '">Voir sa fiche</a> <button type="button" class="btn ghost small" id="arch-duel">' + PX.ico('archive') + ' Archiver ce résultat</button></p></div>';
    PX.store.set('px:duel', { winner: o.s, t: Date.now(), from: duel.from }); PX.confetti(); duel.over = o.s;
    var b = $('#arch-duel'); if (b) b.onclick = function () { archive('Duel : ' + o.d, { winner: o.s, from: duel.from }); };
  }
  $('#duel-start').addEventListener('click', function () {
    var l = S.liked.slice(); if (l.length < 2) return; var st = S.stars.filter(function (x) { return l.indexOf(x) >= 0; }); var rest = l.filter(function (x) { return st.indexOf(x) < 0; });
    var pick = st.concat(rest).slice(0, 16).map(function (s) { return names.by[s]; }).filter(Boolean);
    for (var i = pick.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = pick[i]; pick[i] = pick[j]; pick[j] = t; }
    duel = { q: pick, next: [], round: 1, from: pick.map(function (o) { return o.s; }) }; duelNext();
  });
  $('#duel-area').addEventListener('click', function (e) { var b = e.target.closest('[data-pick]'); if (!b || !duel || !duel.cur) return; var w = names.by[b.dataset.pick]; duel.next.push(w); duel.cur = null; duelNext(); });
  function archive(label, data) { if (window.PX && PX.archive) { PX.archive.add(label, data); PX.toast('Archivé dans Mon espace'); } else PX.toast('Archivage indisponible'); }
  $('#arch-duo').addEventListener('click', function () { var d = PX.store.get(DUO, null); if (!d || !d.match) { PX.toast('Révélez d’abord vos prénoms communs'); return; } archive('Partie à deux : ' + d.match.length + ' en commun', { match: d.match, pct: d.pct }); });
  $('#arch-solo').addEventListener('click', function () { if (!S.liked.length) { PX.toast('Votre liste est vide'); return; } archive('Liste solo : ' + S.liked.length + ' prénoms', { liked: S.liked, stars: S.stars }); });
  /* ---------- démarrage ---------- */
  function route() {
    var h = location.hash;
    if (/^#d=/.test(h)) { $('#duo-join').hidden = false; $('#tool').hidden = true; $('#join-go').onclick = function () { $('#duo-join').hidden = true; $('#tool').hidden = false; setMode('duo'); $('#duo-share').hidden = true; if (startDuo(h.slice(3), true)) area.scrollIntoView({ behavior: 'smooth', block: 'center' }); }; }
    else if (/^#r=/.test(h)) { var m = h.slice(3).split('.'); var d = PX.store.get(DUO, null); if (d && d.code === m[0]) { startDuo(m[0], false); $('#other-code').value = location.href; reveal(location.href); } else { $('#duo-join').hidden = false; $('#duo-join').innerHTML = '<b>Ce lien contient le résultat de votre partenaire.</b> Pour le comparer au vôtre, jouez d’abord la même partie : demandez-lui le lien de la partie (« #d= »).'; } }
  }
  PX.names().then(function (a) { names = a; route(); });
  window.addEventListener('hashchange', function () { if (names) route(); });
})();
