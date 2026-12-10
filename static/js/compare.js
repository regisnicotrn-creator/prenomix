(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, COL = ['#6d4cff', '#ff6f61', '#20c997', '#ffb000', '#3fa7ff'];
  var sel = [], data = {}, mode = 'share', yt = null, fin = $('main [data-finder]');
  fin.setAttribute('data-pick', '1');
  function url() { return location.pathname + (sel.length ? '?n=' + sel.join(',') : ''); }
  function add(s) {
    if (sel.indexOf(s) >= 0) return; if (sel.length >= 5) { PX.toast('5 prénoms maximum'); return; }
    sel.push(s); PX.series(s).then(function (v) { data[s] = v; draw(); });
    draw();
  }
  var FI = null, NU = null;
  function grid(names) {
    var box = $('#cmp-grid'); if (!sel.length) { box.innerHTML = '<p class="muted">Ajoutez des prénoms pour les comparer ligne par ligne : origine, sens, numérologie, pierre, popularité.</p>'; return; }
    var os = sel.map(function (s) { return names.by[s]; }).filter(Boolean), dash = '<span class="muted">–</span>';
    var rows = [
      ['Genre', function (o) { var g = PX.G[o.g]; return '<span class="tag ' + g[1] + '">' + g[0] + '</span>'; }],
      ['Origine', function (o) { var f = FI && FI[o.s]; return o.or ? '<a href="' + PX.url('origine/' + o.or + '/') + '">' + PX.esc(PX.ORI[o.or] || o.or) + '</a>' + (f && f[2] ? '<small>' + PX.esc(f[2]) + '</small>' : '') : (f && f[2] ? PX.esc(f[2]) : dash); }],
      ['Signification', function (o) { var f = FI && FI[o.s]; return f && f[0] ? PX.esc(f[0]) : '<span class="muted">Fiche non rédigée</span>'; }],
      ['Fête', function (o) { var f = FI && FI[o.s]; return f && f[1] ? PX.esc(f[1]) : dash; }],
      ['Numérologie', function (o) { var d = NU && NU[String(o.nu)]; return '<b class="big">' + o.nu + '</b>' + (d ? '<small>' + PX.esc(d.t) + '</small>' : ''); }],
      ['Pierre', function (o) { var d = NU && NU[String(o.nu)]; return d ? '💎 ' + PX.esc(d.p) : dash; }],
      ['Rareté', function (o) { return PX.RA[o.ra]; }],
      ['Tendance', function (o) { return (o.tr === 'hausse' ? '↗ ' : o.tr === 'baisse' ? '↘ ' : '→ ') + PX.TR[o.tr]; }],
      ['Sommet', function (o) { return o.pk; }],
      ['Depuis 1900', function (o) { return PX.nb(o.n) + '<small>naissances</small>'; }],
      ['10 dernières années', function (o) { return PX.nb(o.r) + '<small>naissances</small>'; }]
    ];
    var h = '<div class="cg-corner"></div>' + os.map(function (o, i) { var g = PX.G[o.g]; return '<div class="cg-head ' + g[1] + '" style="--c:' + COL[i] + '"><a href="' + PX.pageUrl(o) + '">' + PX.esc(o.d) + '</a><button type="button" data-rm="' + o.s + '" aria-label="Retirer ' + PX.esc(o.d) + '">×</button></div>'; }).join('');
    rows.forEach(function (r, k) { h += '<div class="cg-label' + (k % 2 ? ' alt' : '') + '">' + r[0] + '</div>' + os.map(function (o) { return '<div class="cg-cell' + (k % 2 ? ' alt' : '') + '">' + r[1](o) + '</div>'; }).join(''); });
    box.style.setProperty('--n', os.length); box.innerHTML = h;
  }
  function rem(s) { sel.splice(sel.indexOf(s), 1); draw(); }
  fin.addEventListener('pick', function (e) { add(e.detail.s); });
  function draw() {
    if (window.history && history.replaceState && !window.HC_PREVIEW) history.replaceState(null, '', url());
    PX.names().then(function (names) {
      $('#picked').innerHTML = sel.map(function (s, i) { return '<span class="picked" style="--c:' + COL[i] + '">' + PX.esc(names.by[s].d) + '<button type="button" data-rm="' + s + '" aria-label="Retirer ' + PX.esc(names.by[s].d) + '">×</button></span>'; }).join('');
      grid(names);
      var ready = sel.filter(function (s) { return data[s]; });
      if (!ready.length || !yt) { $('#cmp-chart').innerHTML = sel.length ? '<p class="muted">Chargement…</p>' : '<p class="muted">Ajoutez un prénom pour commencer.</p>'; $('#cmp-legend').innerHTML = ''; return; }
      var W = 700, H = 300, L = 48, R = 12, T = 12, B = 28, y0 = 1900;
      var vals = ready.map(function (s) { return data[s].map(function (v, k) { return mode === 'share' ? v / yt[k] * 100 : v; }); });
      var mx = Math.max.apply(null, [].concat.apply([], vals)) || 1, step = Math.pow(10, Math.floor(Math.log10(mx)));
      [1, 2, 2.5, 5, 10].some(function (m) { if (mx / (step * m) <= 4) { step *= m; return true; } });
      var top = Math.ceil(mx / step) * step || step, X = function (k) { return L + (W - L - R) * k / 124; }, Y = function (v) { return T + (H - T - B) * (1 - v / top); }, g = '';
      for (var v = 0; v <= top + 1e-9; v += step) g += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + (mode === 'share' ? (Math.round(v * 100) / 100).toLocaleString('fr-FR') + ' %' : Math.round(v).toLocaleString('fr-FR')) + '</text>';
      for (var yr = 1900; yr <= 2024; yr += 25) g += '<text x="' + X(yr - y0) + '" y="' + (H - 6) + '" text-anchor="middle">' + yr + '</text>';
      var lines = ready.map(function (s, i) { var c = COL[sel.indexOf(s)]; return '<polyline fill="none" stroke="' + c + '" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" points="' + vals[i].map(function (x, k) { return X(k).toFixed(1) + ',' + Y(x).toFixed(1); }).join(' ') + '"/>'; }).join('');
      $('#cmp-chart').innerHTML = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Courbes de popularité comparées">' + g + lines + '</svg>';
      $('#cmp-legend').innerHTML = sel.map(function (s, i) { return '<span><i style="background:' + COL[i] + '"></i>' + PX.esc(names.by[s].d) + '</span>'; }).join('');
    });
  }
  $('main').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) rem(b.dataset.rm); });
  document.querySelectorAll('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { mode = b.dataset.mode; document.querySelectorAll('[data-mode]').forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); draw(); }); });
  $('#cmp-share').addEventListener('click', function () { var u = location.origin + url(); if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { PX.toast('Lien copié'); }); else PX.toast(u); });
  PX.load('fiches').then(function (f) { FI = f; draw(); }); PX.load('numerologie').then(function (n) { NU = n; draw(); });
  PX.years().then(function (y) { yt = y; var p = new URLSearchParams(location.search).get('n'); if (p) p.split(',').slice(0, 5).forEach(add); draw(); });
})();
