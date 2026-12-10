(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var V = 'aeiouyàâäéèêëîïôöùûü', sel = { g: 'x', amb: '', len: '' }, NAMES = null, KEY = {}, model = null, NUMD = null;
  function isV(c) { return V.indexOf(c) >= 0; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function base(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, ''); }
  function red(n) { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = String(n).split('').reduce(function (a, c) { return a + +c; }, 0); return n; }
  function numero(s) { var t = 0; base(s).split('').forEach(function (c) { t += (c.charCodeAt(0) - 65) % 9 + 1; }); return red(t); }
  function syl(s) { var m = s.toLowerCase().replace(/e$/, '').match(/[aeiouyàâäéèêëîïôöùûü]+/g); return Math.max(1, m ? m.length : 1); }

  /* origines */
  PX.names().then(function (all) {
    NAMES = all; all.forEach(function (o) { KEY[o.k] = 1; });
    var o = $('#cr-o'), seen = {};
    all.forEach(function (x) { if (x.or) seen[x.or] = (seen[x.or] || 0) + 1; });
    Object.keys(seen).filter(function (k) { return seen[k] >= 15; }).sort().forEach(function (k) { var e = document.createElement('option'); e.value = k; e.textContent = PX.ORI[k] || k; o.appendChild(e); });
  });
  PX.load('numerologie').then(function (d) { NUMD = d; });

  $$('#cr-form .chips').forEach(function (g) {
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return; var k = g.dataset.group, on = b.getAttribute('aria-pressed') === 'true';
      $$('.chip', g).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.classList.remove('on'); });
      if (!on) { b.setAttribute('aria-pressed', 'true'); b.classList.add('on'); sel[k] = b.dataset.v; } else sel[k] = k === 'g' ? 'x' : '';
    });
  });

  /* corpus d'apprentissage selon les critères */
  function corpus() {
    var o = $('#cr-o').value, c = NAMES.filter(function (x) {
      if (x.co || x.r < 20 && x.n < 400) return false;
      if (sel.g === 'f' && x.g !== 'f' && x.g !== 'pf') return false;
      if (sel.g === 'm' && x.g !== 'm' && x.g !== 'pm') return false;
      if (o && x.or !== o) return false;
      if (sel.amb === 'retro' && x.pk >= 1965) return false;
      if (sel.amb === 'actuel' && x.pk < 2000) return false;
      return /^[a-zà-ÿ]+$/.test(x.k.toLowerCase()) || true;
    });
    if (c.length < 60) c = NAMES.filter(function (x) { return !x.co && x.n >= 400 && (sel.g === 'x' || (sel.g === 'f' ? x.g === 'f' || x.g === 'pf' : x.g === 'm' || x.g === 'pm')); });
    return c;
  }
  function build(c) {
    var m = {}, starts = [];
    c.forEach(function (x) {
      var w = '^^' + x.d.toLowerCase() + '$', wt = Math.min(6, 1 + Math.floor(Math.log10(x.n + 1)));
      starts.push(x.d.toLowerCase().slice(0, 2));
      for (var i = 2; i < w.length; i++) { var k = w.slice(i - 2, i), ch = w[i]; (m[k] = m[k] || []); for (var j = 0; j < wt; j++) m[k].push(ch); }
    });
    return { m: m, starts: starts };
  }
  function walk(prefix) {
    var w = prefix ? prefix.toLowerCase() : pick(model.starts), st = '^^' + w, guard = 0;
    st = '^^' + w;
    while (guard++ < 16) {
      var nx = model.m[st.slice(-2)]; if (!nx) return null; var ch = pick(nx);
      if (ch === '$') return w; w += ch; st += ch;
    }
    return null;
  }
  var STEM = { f: ['aur', 'ambr', 'flor', 'lun', 'ély', 'iri', 'oré', 'cél', 'lys', 'sol', 'mar', 'ver', 'ori', 'oph', 'nao', 'ale'], m: ['aur', 'tem', 'ely', 'sol', 'mar', 'alb', 'cél', 'ori', 'ver', 'ael', 'ner', 'ély', 'tim', 'lor', 'oph', 'zeph'], x: ['aur', 'sol', 'mar', 'ély', 'cél', 'ori', 'lun', 'ver', 'iri'] };
  var SUF = { f: ['a', 'ine', 'ée', 'ia', 'elle', 'ane', 'ys', 'ona', 'ana', 'ila'], m: ['an', 'ien', 'ael', 'ys', 'o', 'ian', 'ec', 'in', 'ael', 'ino'], x: ['a', 'an', 'ys', 'el', 'io', 'ia'] };
  function fusion(names) {
    var out = [];
    for (var t = 0; t < 12; t++) {
      var a = pick(names).toLowerCase(), b = pick(names).toLowerCase();
      var cutA = Math.max(2, Math.min(a.length - 1, Math.round(a.length * (.4 + Math.random() * .3)))), cutB = Math.max(1, Math.min(b.length - 2, Math.round(b.length * (.35 + Math.random() * .35))));
      var w = a.slice(0, cutA) + b.slice(cutB); if (a === b) w = a.slice(0, cutA) + pick(SUF[sel.g] || SUF.x);
      out.push(w);
    }
    return out;
  }
  function good(w, o) {
    if (!w || w.length < 3 || w.length > 10) return false;
    if (!/[aeiouyàâäéèêëîïôöùûü]/.test(w)) return false;
    if (/[^a-zàâäéèêëîïôöùûüçœ]/.test(w)) return false;
    if (/[bcdfghjklmnpqrstvwxzç]{3}/.test(w.replace(/(ch|ph|th|sh|gn|rs|rt|st)/g, 'a'))) return false;
    var cl = w.match(/[bcdfghjklmnpqrstvwxzç]{2}/g) || [], OKP = /^(ch|ph|th|sh|gn|rs|rt|rn|rm|rl|rd|rc|ld|lm|ln|lt|lv|lb|lc|lf|lp|nd|nt|ng|nc|ns|nn|nf|st|sp|sc|sl|sm|sn|ss|mb|mp|mm|ll|rr|tt|ff|pp|dd|bb|cc|gg|ck|ct|pt|ph|bl|br|cl|cr|dr|fl|fr|gl|gr|pl|pr|tr|vr|sk|xt|rv|ls|ns|ms|ts|ds|rk|lk|nk|wn)$/;
    for (var ci = 0; ci < cl.length; ci++) if (!OKP.test(cl[ci])) return false;
    if (/(.)\1\1/.test(w)) return false;
    if (/[aeiouyàâäéèêëîïôöùûü]{4}/.test(w)) return false;
    var k = PX.norm(w); if (KEY[k]) return false;
    var L = w.length, len = sel.len, sy = syl(w);
    if (len === 'c' && (L < 3 || L > 4 || sy > 2)) return false;
    if (len === 'm' && (L < 5 || L > 6 || sy > 3)) return false;
    if (len === 'l' && (L < 7 || L > 10 || sy > 4)) return false;
    if (!len && (L < 4 || L > 8 || sy > 3)) return false;
    if (o.start && PX.norm(w).indexOf(PX.norm(o.start)) !== 0) return false; if (o.end && PX.norm(w).slice(-PX.norm(o.end).length) !== PX.norm(o.end)) return false;
    var last = w[w.length - 1];
    if (sel.amb === 'doux') { if (!/[aeéiouyl]|ne$|ie$/.test(last) ) return false; var soft = (w.match(/[lmnrsvaeiouyé]/g) || []).length / w.length; if (soft < .8 || /[kqxzg]/.test(w)) return false; }
    if (sel.amb === 'fort') { if (!(/[rtdkbgcxz]/.test(w)) || (/[aeiouyé]$/.test(last) && !/o$/.test(last) && Math.random() < .7)) return false; }
    if (sel.g === 'f' && /[^aeéiouyslnrtdc]$/.test(last) && !/[a-zé]e$/.test(w)) return false;
    return true;
  }
  function near(w) {
    var best = null, bs = 0, k = PX.norm(w);
    NAMES.forEach(function (x) { if (x.n < 800) return; var s = 0, i = 0; while (i < k.length && i < x.k.length && k[i] === x.k[i]) i++; s += i * 1.5; var j = 0; while (j < k.length && j < x.k.length && k[k.length - 1 - j] === x.k[x.k.length - 1 - j]) j++; s += j; if (s > bs) { bs = s; best = x; } });
    return bs >= 4 ? best : null;
  }
  function generate() {
    var rawS = $('#cr-s').value.trim().toLowerCase(), o = { start: rawS, end: $('#cr-e').value.trim().toLowerCase() }, pool = {}, tries = 0, res = [];
    var liked = $('#cr-b').value.split(/[,;]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 1; });
    var fav = []; liked.forEach(function (n) { var k = PX.norm(n); var f = NAMES.filter(function (x) { return x.k === k; })[0]; fav.push(f ? f.d : cap(n)); });
    model = build(corpus());
    function add(w) { if (!w) return; w = w.toLowerCase(); if (pool[w] || !good(w, o)) return; pool[w] = 1; res.push(w); }
    if (fav.length) { for (var f = 0; f < 6; f++) fusion(fav.length > 1 ? fav : fav.concat(fav)).forEach(add); }
    if (sel.amb === 'nature') { var g = sel.g, tt = 0; while (tt++ < 400 && res.length < 40) add(pick(STEM[g] || STEM.x) + pick(SUF[g] || SUF.x)); }
    while (tries++ < 6000 && res.length < 60) add(walk(o.start));
    return res;
  }
  function score(w) { return -Math.abs(syl(w) - 2.2) - Math.abs(w.length - 6) * .25 - (/[aeiouy]{3}/.test(w) ? 1 : 0) + Math.random() * 1.5; }

  function numLine(w) {
    var n = numero(w), d = NUMD && NUMD[n]; return d ? '<span class="cube-mini">' + n + '</span> ' + PX.esc(d.t) + ' · 💎 ' + PX.esc(d.p) : '';
  }
  function card(w, kept) {
    var d = cap(w), nr = near(w);
    return '<article class="crcard"><div>' + PX.blocks(d, 'md') + '</div><p class="muted" style="margin:.3rem 0">' + d.length + ' lettres · ' + syl(w) + ' syllabe' + (syl(w) > 1 ? 's' : '') + (nr ? ' · fait penser à <a href="' + PX.pageUrl(nr) + '">' + PX.esc(nr.d) + '</a>' : '') + '</p><p style="margin:.2rem 0 .6rem;font-size:.92rem">' + numLine(w) + '</p><div class="crbtns"><button type="button" class="btn small ' + (kept ? 'sun' : '') + '" data-keep="' + w + '">' + (kept ? '♥ Gardé' : '♡ Garder') + '</button> <a class="btn ghost small" href="' + PX.url('test-nom/') + '?p=' + encodeURIComponent(d) + '">Tester avec mon nom</a> <a class="btn ghost small" href="' + PX.url('numerologie/') + '?p=' + encodeURIComponent(d) + '">Numérologie</a></div></article>';
  }
  var cur = [];
  function kept() { return PX.store.get('px:made', []); }
  function drawKept() {
    var k = kept(); $('#cr-keep').hidden = !k.length;
    $('#cr-kept').innerHTML = k.map(function (w) { return '<span class="picked" style="--c:#6d4cff">' + PX.esc(cap(w)) + '<button type="button" data-rm="' + w + '" aria-label="Retirer ' + PX.esc(cap(w)) + '">×</button></span>'; }).join(' ');
  }
  function show() {
    var k = kept(); $('#cr-out').innerHTML = '<div class="crgrid">' + cur.map(function (w) { return card(w, k.indexOf(w) >= 0); }).join('') + '</div><p><button type="button" class="btn" id="cr-more">↻ Encore d’autres prénoms</button></p>';
    $('#cr-more').addEventListener('click', run);
  }
  function run() {
    if (!NAMES) { PX.toast('Chargement des prénoms…'); PX.names().then(run); return; }
    var r = generate();
    if (!r.length) { $('#cr-out').innerHTML = '<div class="callout">Aucun prénom ne correspond à tous ces critères. Essayez de retirer « commence par » ou « se termine par », ou de choisir une autre longueur.</div>'; return; }
    r.sort(function (a, b) { return score(b) - score(a); }); cur = r.slice(0, 8); show(); PX.track('prenom_original_genere');
  }
  $('#cr-go').addEventListener('click', run);
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-keep]'); if (b) { var k = kept(), w = b.dataset.keep, i = k.indexOf(w); if (i >= 0) k.splice(i, 1); else k.push(w); PX.store.set('px:made', k); if (i < 0) PX.track('prenom_original_garde'); drawKept(); show(); return; }
    var r = e.target.closest('#cr-kept [data-rm]'); if (r) { var k2 = kept(); k2.splice(k2.indexOf(r.dataset.rm), 1); PX.store.set('px:made', k2); drawKept(); if (cur.length) show(); }
  });
  $('#cr-clear').addEventListener('click', function () { PX.store.set('px:made', []); drawKept(); if (cur.length) show(); });
  drawKept();
})();
