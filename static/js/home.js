/* Accueil : la scène réagit quand on tape un prénom. */
(function () {
  'use strict';
  var stage = document.getElementById('stage-name'), spark = document.getElementById('stage-spark'), info = document.getElementById('stage-info'), link = document.getElementById('stage-link');
  var input = document.querySelector('main [data-finder] input'); if (!stage || !input) return;
  function spk(v) { var w = 300, h = 60, m = Math.max.apply(null, v) || 1; return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="sparkline" aria-hidden="true"><polyline points="' + v.map(function (x, k) { return (w * k / (v.length - 1)).toFixed(1) + ',' + (h - 4 - (h - 8) * x / m).toFixed(1); }).join(' ') + '" fill="none" stroke="#6d4cff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
  var last = '', label = document.getElementById('stage-label');
  /* prénom du jour : même choix pour tout le monde, change chaque jour (UTC) */
  var jour = null;
  function show(o, tag) {
    last = o.s; label.textContent = tag;
    stage.innerHTML = PX.blocks(o.d, 'lg'); link.href = PX.pageUrl(o);
    PX.load('numerologie').then(function (nd) { var n = nd[o.nu]; info.textContent = PX.G[o.g][0] + ' · chiffre ' + o.nu + (n ? ' · ' + n.t.toLowerCase() : '') + ' · ' + PX.nb(o.n) + ' naissances depuis 1900'; });
    PX.series(o.s).then(function (v) { if (v && last === o.s) spark.innerHTML = spk(v); });
  }
  PX.names().then(function (all) {
    var pool = all.slice(0, Math.min(600, all.length)), d = Math.floor(Date.now() / 86400000);
    jour = pool[(d * 7919) % pool.length]; if (jour && !input.value) show(jour, 'Prénom du jour');
  });
  input.addEventListener('input', function () {
    var q = PX.norm(input.value); if (!q) { if (jour) show(jour, 'Prénom du jour'); return; }
    PX.names().then(function (all) {
      var o = null; for (var i = 0; i < all.length; i++) if (all[i].k.indexOf(q) === 0) { o = all[i]; break; }
      if (!o || o.s === last) return; show(o, 'Votre recherche');
    });
  });
})();

/* Fête du jour : calendrier des prénoms fêtés (date du navigateur). */
(function () {
  'use strict';
  var box = document.getElementById('fete-day'), txt = document.getElementById('fete-txt'); if (!box || !txt || !window.PX) return;
  PX.load('fete-jour').then(function (d) {
    var t = new Date(), k = ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2), f = d && d[k]; if (!f) return;
    var links = f.n.map(function (n) { return n[1] ? '<a href="' + (n[2] ? PX.url('prenom/' + n[1] + '/') : PX.url('nom/') + '?p=' + n[1]) + '">' + PX.esc(n[0]) + '</a>' : PX.esc(n[0]); });
    txt.innerHTML = '<b>Fête du jour</b> : ' + (f.l ? PX.esc(f.l) + (links.length ? ' · bonne fête aux ' : '') : 'bonne fête aux ') + (links.length ? links.join(', ') : '');
    if (!links.length && !f.l) txt.innerHTML = '<b>Fête du jour</b> : ' + PX.esc(f.t);
    box.hidden = false;
  }).catch(function () {});
})();
