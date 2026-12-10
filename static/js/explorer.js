(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var list = $('#x-list'), count = $('#x-count'), more = $('#x-more'), all = [], shown = 0, res = [], STEP = 72, picked = [];
  var st = { g: [], ra: [], st: [], tr: [], nu: [] };
  function match(o, q) {
    var g = st.g[0]; if (g === 'f' && o.g !== 'f' && o.g !== 'pf') return false; if (g === 'm' && o.g !== 'm' && o.g !== 'pm') return false; if (g === 'x' && o.g !== 'x' && o.g !== 'pf' && o.g !== 'pm') return false;
    if (st.ra.length && st.ra.indexOf(o.ra) < 0) return false;
    if (st.tr.length && st.tr[0] !== o.tr) return false;
    if (st.nu.length && st.nu.indexOf(String(o.nu)) < 0) return false;
    for (var i = 0; i < st.st.length; i++) { var v = st.st[i]; if (v === 'co') { if (!o.co) return false; } else if (v === 'fiche') { if (!o.fi) return false; } else if (o.st.indexOf(v) < 0) return false; }
    var ini = $('#x-i').value; if (ini && o.i !== ini) return false;
    var L = $('#x-l').value; if (L) { if (L === '4' && o.len > 4) return false; if (L === '9' && o.len < 9) return false; if (L.indexOf('-') > 0) { var p = L.split('-'); if (o.len < +p[0] || o.len > +p[1]) return false; } }
    var sy = $('#x-s').value; if (sy) { if (sy === '4' ? o.sy < 4 : o.sy !== +sy) return false; }
    var oo = $('#x-or').value; if (oo && (oo === '-' ? o.or : o.or !== oo)) return false;
    if (q && o.k.indexOf(q) < 0) return false;
    return true;
  }
  function card(o) {
    return PX.ncard(o, '<label class="cmpbox"><input type="checkbox" data-cmp="' + o.s + '"' + (picked.indexOf(o.s) >= 0 ? ' checked' : '') + '> Comparer</label>');
  }
  function run() {
    var q = PX.norm($('#x-q').value), o = $('#x-o').value;
    res = all.filter(function (x) { return match(x, q); });
    var cmp = { rr: function (a, b) { return a.rr - b.rr; }, n: function (a, b) { return b.n - a.n; }, az: function (a, b) { return a.k < b.k ? -1 : 1; }, rare: function (a, b) { return b.rr - a.rr; },
      up: function (a, b) { return (b.tr === 'hausse') - (a.tr === 'hausse') || a.rr - b.rr; } }[o];
    res.sort(cmp); shown = 0; list.innerHTML = ''; page();
    var nf = st.g.length + st.ra.length + st.st.length + st.tr.length + st.nu.length + ['x-i', 'x-l', 'x-s', 'x-or'].filter(function (id) { return $('#' + id).value; }).length; var fn = $('#f-n'); fn.textContent = nf; fn.hidden = !nf; $('#f-count').textContent = res.length ? PX.nb(res.length) + ' prénoms' : 'résultats';
    count.textContent = res.length ? PX.nb(res.length) + ' prénom' + (res.length > 1 ? 's' : '') + ' correspondent' : 'Aucun prénom ne correspond : essayez d’enlever un critère.';
  }
  function page() { list.insertAdjacentHTML('beforeend', res.slice(shown, shown + STEP).map(card).join('')); shown += STEP; more.hidden = shown >= res.length; PX.paintFavs(); }
  $$('.chips[data-group]').forEach(function (grp) {
    grp.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var key = grp.dataset.group, v = b.dataset.v, multi = grp.dataset.multi !== '0' && key !== 'g' && key !== 'tr';
      var on = b.getAttribute('aria-pressed') === 'true';
      if (!multi) $$('button', grp).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', on ? 'false' : 'true');
      st[key] = $$('button[aria-pressed="true"]', grp).map(function (x) { return x.dataset.v; }); run();
    });
  });
  ['x-q', 'x-i', 'x-l', 'x-s', 'x-o', 'x-or'].forEach(function (id) { $('#' + id).addEventListener('input', run); });
  more.addEventListener('click', page);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { if (en[0].isIntersecting && shown < res.length) page(); }, { rootMargin: '900px' }).observe(more);
  /* panneau de critères sur mobile */
  var side = $('#filters');
  $('#f-open').addEventListener('click', function () { side.classList.add('open'); document.body.classList.add('lock'); });
  function closeSide() { side.classList.remove('open'); document.body.classList.remove('lock'); }
  $('#f-close').addEventListener('click', closeSide); $('#f-apply').addEventListener('click', closeSide);
  $('#x-reset').addEventListener('click', function () { $$('.chip[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); st = { g: [], ra: [], st: [], tr: [], nu: [] }; $('#x-q').value = ''; ['x-i', 'x-l', 'x-s', 'x-or'].forEach(function (id) { $('#' + id).value = ''; }); $('#x-o').value = 'rr'; run(); });
  /* état <-> adresse : permet d'enregistrer une recherche */
  var IDS = { q: 'x-q', i: 'x-i', l: 'x-l', s: 'x-s', or: 'x-or', o: 'x-o' };
  function toParams() {
    var p = new URLSearchParams();
    ['g', 'ra', 'st', 'tr', 'nu'].forEach(function (k) { if (st[k].length) p.set(k, st[k].join(',')); });
    Object.keys(IDS).forEach(function (k) { var v = $('#' + IDS[k]).value; if (v && !(k === 'o' && v === 'rr')) p.set(k, v); });
    return p.toString();
  }
  function fromParams(qs) {
    var p = new URLSearchParams(qs);
    ['g', 'ra', 'st', 'tr', 'nu'].forEach(function (k) {
      var v = (p.get(k) || '').split(',').filter(Boolean); st[k] = v;
      $$('.chips[data-group="' + k + '"] button').forEach(function (b) { b.setAttribute('aria-pressed', v.indexOf(b.dataset.v) >= 0 ? 'true' : 'false'); });
    });
    Object.keys(IDS).forEach(function (k) { if (p.get(k) !== null) $('#' + IDS[k]).value = p.get(k); });
    if (p.get('o') === 'x') $('#x-or').value = '';
  }
  var sv = $('#x-save');
  if (sv) sv.addEventListener('click', function () {
    var qs = toParams(); if (!qs) { PX.toast('Choisissez d’abord quelques critères'); return; }
    var name = prompt('Nom de cette recherche :', 'Ma recherche'); if (!name) return;
    var a = PX.store.get('px:searches', []); a.unshift({ n: name.slice(0, 60), q: qs, c: res.length, t: Date.now() }); PX.store.set('px:searches', a.slice(0, 50));
    PX.toast('Recherche enregistrée dans Mon espace');
  });
  var tray = $('#tray');
  list.addEventListener('change', function (e) {
    var c = e.target.closest('[data-cmp]'); if (!c) return; var s = c.dataset.cmp, i = picked.indexOf(s);
    if (c.checked) { if (picked.length >= 5) { c.checked = false; PX.toast('5 prénoms maximum'); return; } picked.push(s); } else if (i >= 0) picked.splice(i, 1);
    tray.hidden = !picked.length; $('#tray-n').textContent = picked.length; $('#tray-go').href = PX.url('comparer/') + '?n=' + picked.join(',');
  });
  $('#tray-clear').addEventListener('click', function () { picked = []; tray.hidden = true; $$('[data-cmp]').forEach(function (c) { c.checked = false; }); });
  PX.names().then(function (a) { all = a; var p = new URLSearchParams(location.search); if (p.get('o') && !$('#x-o option[value="' + p.get('o') + '"]')) { p.set('or', p.get('o')); p.delete('o'); } fromParams(p.toString()); run(); });
})();
