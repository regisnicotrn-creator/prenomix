(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var slug = new URLSearchParams(location.search).get('p') || '';
  function nf(n) { return PX.nb(n); }
  PX.names().then(function (all) {
    var o = all.by[slug]; $('#nom-load').hidden = true;
    if (!o) { $('#nom-404').hidden = false; return; }
    var g = PX.G[o.g];
    document.title = 'Prénom ' + o.d + ' : popularité, genre et numérologie | Prénomix';
    $('#n-h1').textContent = 'Prénom ' + o.d; $('#n-blocks').innerHTML = PX.blocks(o.d, 'lg', true);
    $('#n-tags').innerHTML = '<span class="tag ' + g[1] + '">' + g[0] + '</span><span class="tag">' + PX.RA[o.ra] + '</span><span class="tag">' + PX.TR[o.tr] + '</span>' + (o.or ? '<a class="tag" href="' + PX.url('origine/' + o.or + '/') + '">' + PX.esc(PX.ORI[o.or] || o.or) + '</a>' : '') + (o.co ? '<span class="tag">Prénom composé</span>' : '');
    $('#n-intro').textContent = o.d + ' est un prénom peu donné : ' + nf(o.n) + ' bébés l’ont reçu en France depuis 1900, avec un sommet en ' + o.pk + '. Cette fiche est générée à la demande à partir des données de l’Insee.';
    $('#n-facts').innerHTML = [[nf(o.n), 'naissances depuis 1900'], [o.pk, 'année du sommet'], [nf(o.r), 'naissances sur les 10 dernières années'], [o.len + ' lettres', o.sy + (o.sy > 1 ? ' syllabes' : ' syllabe')]].map(function (f) { return '<div class="fact"><b>' + f[0] + '</b><span>' + f[1] + '</span></div>'; }).join('');
    $('#n-fav').setAttribute('data-fav', o.s); PX.paintFavs();
    $('#n-cmp').href = PX.url('comparer/') + '?n=' + o.s; $('#n-test').href = PX.url('test-nom/') + '?p=' + encodeURIComponent(o.d);
    document.querySelector('#nom-out').hidden = false;
    PX.series(o.s).then(function (a) {
      if (!a) return; var W = 900, H = 260, L = 44, R = 12, T = 12, B = 26, mx = Math.max.apply(null, a) || 1, step = Math.pow(10, Math.floor(Math.log10(mx)));
      [1, 2, 2.5, 5, 10].some(function (m) { if (mx / (step * m) <= 4) { step *= m; return true; } }); var top = Math.ceil(mx / step) * step || step;
      var X = function (k) { return L + (W - L - R) * k / 124; }, Y = function (v) { return T + (H - T - B) * (1 - v / top); }, gr = '', pts = a.map(function (v, k) { return X(k).toFixed(1) + ',' + Y(v).toFixed(1); }).join(' ');
      for (var v = 0; v <= top + 1e-9; v += step) gr += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + Math.round(v).toLocaleString('fr-FR') + '</text>';
      for (var yr = 1900; yr <= 2024; yr += 25) gr += '<text x="' + X(yr - 1900) + '" y="' + (H - 6) + '" text-anchor="middle">' + yr + '</text>';
      $('#n-chart').innerHTML = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Naissances par an de 1900 à 2024">' + gr + '<polygon points="' + X(0) + ',' + Y(0) + ' ' + pts + ' ' + X(124) + ',' + Y(0) + '" fill="#6d4cff" opacity=".18"/><polyline points="' + pts + '" fill="none" stroke="#6d4cff" stroke-width="3" stroke-linejoin="round"/></svg>';
    });
    PX.load('numerologie').then(function (N) {
      var d = N[String(o.nu)]; if (!d) return;
      $('#n-num').innerHTML = '<h2 style="margin:0 0 .6rem;font-size:1.4rem">Numérologie</h2><div class="perso-grid"><div class="perso-num"><span class="bignum">' + o.nu + '</span><b>' + PX.esc(d.t) + '</b><small>Chiffre ' + o.nu + '</small></div><div><p class="chips-line">' + d.m.map(function (w) { return '<span class="tag">' + PX.esc(w) + '</span>'; }).join('') + '</p><p>' + PX.esc(d.r) + '</p><p class="stone"><span aria-hidden="true">💎</span> <b>Pierre associée : ' + PX.esc(d.p) + '</b></p></div></div><p class="muted" style="font-size:.9rem">Tradition symbolique proposée pour le plaisir, sans valeur scientifique. <a href="' + PX.url('numerologie/') + '?p=' + encodeURIComponent(o.d) + '">Calculer avec un nom de famille</a>.</p>';
    });
  });
})();
