(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  function base(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, ''); }
  function red(n) { while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = String(n).split('').reduce(function (a, c) { return a + +c; }, 0); return n; }
  function num(s) { var t = 0, v = 0; base(s).split('').forEach(function (c) { var x = (c.charCodeAt(0) - 65) % 9 + 1; t += x; if ('AEIOUY'.indexOf(c) >= 0) v += x; }); return [red(t), red(v), red(t - v)]; }
  var TXT = { 1: 'meneur, indépendant, pionnier', 2: 'diplomate, sensible, coopératif', 3: 'créatif, communicatif, solaire', 4: 'fiable, organisé, bâtisseur', 5: 'curieux, libre, aventurier', 6: 'attentionné, protecteur, familial', 7: 'réfléchi, intuitif, chercheur', 8: 'ambitieux, déterminé, entreprenant', 9: 'généreux, idéaliste, humaniste', 11: 'intuitif et inspiré (nombre maître)', 22: 'bâtisseur visionnaire (nombre maître)', 33: 'guide bienveillant (nombre maître)' };
  var esc = PX.esc;

  /* numérologie : prénom, nom et nom complet */
  var np = $('#n-p');
  if (np) {
    var nn = $('#n-n'), out = $('#n-out');
    var box = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; };
    var f = function () {
      var p = np.value.trim(), n = nn.value.trim();
      if (!base(p) && !base(n)) { out.innerHTML = '<p class="muted">Tapez un prénom, puis votre nom de famille pour obtenir le chiffre du nom complet.</p>'; return; }
      var a = num(p), c = num(n), b = num(p + ' ' + n);
      PX.load('numerologie').then(function (nd) {
        var h = '';
        if (base(p)) h += '<div style="margin-bottom:.8rem">' + PX.blocks(p, 'md') + '</div>';
        if (base(p)) h += '<h3 class="nh">Le prénom</h3><div class="num-box">' + box(a[0], 'chiffre du prénom') + box(a[1], 'âme (voyelles)') + box(a[2], 'personnalité (consonnes)') + '</div><p style="margin:.7rem 0 .2rem"><b>' + esc(nd[a[0]].t) + '</b> · ' + nd[a[0]].m.map(esc).join(', ') + '</p><p style="margin:0">' + esc(nd[a[0]].r) + '</p><p class="stone">💎 Pierre associée : <b>' + esc(nd[a[0]].p) + '</b></p>';
        if (base(p) && base(n)) {
          h += '<h3 class="nh">Le prénom et le nom ensemble</h3><div class="num-box">' + box(c[0], 'chiffre du nom') + box(b[0], 'chiffre du nom complet') + box(b[1], 'âme') + box(b[2], 'personnalité') + '</div><p style="margin:.7rem 0 .2rem"><b>' + esc(nd[b[0]].t) + '</b> · ' + nd[b[0]].m.map(esc).join(', ') + '</p><p style="margin:0">' + esc(nd[b[0]].r) + '</p><p class="stone">💎 Pierre du nom complet : <b>' + esc(nd[b[0]].p) + '</b></p>';
        } else if (base(p)) {
          h += '<p class="callout">Ajoutez votre <b>nom de famille</b> pour calculer aussi le chiffre du nom complet.</p>';
        }
        out.innerHTML = h + '<p class="muted" style="font-size:.9rem">Pour le plaisir : sans valeur scientifique.</p>';
      });
    };
    var q = new URLSearchParams(location.search); if (q.get('p')) np.value = q.get('p'); if (q.get('n')) nn.value = q.get('n'); if (q.get('p') || q.get('n')) f();
    np.addEventListener('input', f); nn.addEventListener('input', f);
  }

  /* test avec le nom de famille */
  var tp = $('#t-p');
  if (tp) {
    var tn = $('#t-n'), to = $('#t-out');
    var vow = function (c) { return 'aeiouyàâäéèêëîïôöùûü'.indexOf(c) >= 0; };
    var syl = function (s) { var t = 0; base(s).toLowerCase(); s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[-' ]/).forEach(function (w) { var g = w.match(/[aeiouy]+/g) || []; var c = g.length; if (/e$/.test(w) && c > 1 && !/(ie|ue)$/.test(w)) c--; t += w ? Math.max(c, 1) : 0; }); return Math.max(t, 1); };
    var g = function () {
      var p = tp.value.trim(), n = tn.value.trim(); if (!base(p) || !base(n)) { to.innerHTML = '<p class="muted">Remplissez les deux champs.</p>'; return; }
      var pl = p.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), nl = n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      var pts = [], ok = [], sp = syl(p), sn = syl(n);
      var lp = pl[pl.length - 1], fn = nl[0];
      if (vow(lp) && vow(fn) && !(lp === 'e')) pts.push('Le prénom finit par une voyelle prononcée (« ' + lp + ' ») et le nom commence par une voyelle (« ' + fn + ' ») : les sons s’enchaînent sans pause.'); else ok.push('Le prénom et le nom s’enchaînent sans heurt de voyelles.');
      if (pl.slice(-2) === nl.slice(-2) || pl.slice(-3) === nl.slice(-3)) pts.push('Le prénom et le nom se terminent de la même façon : ça fait une rime.'); else ok.push('Pas de rime entre le prénom et le nom.');
      if (pl[0] === nl[0]) pts.push('Même initiale pour le prénom et le nom : effet « allitération » (Marilyn Monroe), charmant ou répétitif selon les goûts.');
      if (sp === sn && sp <= 2) pts.push('Même rythme : ' + sp + ' syllabe(s) chacun.'); else ok.push('Rythme : ' + sp + ' syllabe(s) pour le prénom, ' + sn + ' pour le nom.');
      if (pl.length + nl.length > 20) pts.push('Au total, ' + (pl.length + nl.length) + ' lettres : long à écrire sur un formulaire.'); else ok.push('Longueur confortable : ' + (pl.length + nl.length) + ' lettres.');
      if (pl === nl) pts.push('Prénom et nom identiques.');
      var verdict = pts.length === 0 ? '🎉 Ça sonne comme une évidence' : pts.length === 1 ? '👍 Ça sonne bien, un petit point à entendre' : '🤔 À dire à voix haute plusieurs fois';
      to.innerHTML = '<div style="margin-bottom:.8rem">' + PX.blocks(p + ' ' + n, 'sm') + '</div><h3 style="margin-top:0">' + verdict + '</h3><p>Initiales : <b>' + esc((base(p)[0] || '') + '.' + (base(n)[0] || '') + '.') + '</b></p>' +
        (pts.length ? '<h3>À entendre</h3><ul>' + pts.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '<h3>Ça passe</h3><ul>' + ok.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    };
    var q2 = new URLSearchParams(location.search); if (q2.get('p')) tp.value = q2.get('p'); if (q2.get('n')) tn.value = q2.get('n'); if (tp.value && tn.value) g();
    tp.addEventListener('input', g); tn.addEventListener('input', g);
  }

  /* date de naissance */
  var dob = $('#dob');
  if (dob) {
    var S = [['Capricorne', 12, 22, 1, 19, 'sérieux et persévérant'], ['Verseau', 1, 20, 2, 18, 'original et indépendant'], ['Poissons', 2, 19, 3, 20, 'rêveur et sensible'], ['Bélier', 3, 21, 4, 19, 'fonceur et courageux'], ['Taureau', 4, 20, 5, 20, 'patient et sensuel'], ['Gémeaux', 5, 21, 6, 20, 'curieux et vif'], ['Cancer', 6, 21, 7, 22, 'protecteur et tendre'], ['Lion', 7, 23, 8, 22, 'généreux et solaire'], ['Vierge', 8, 23, 9, 22, 'précis et attentionné'], ['Balance', 9, 23, 10, 22, 'diplomate et esthète'], ['Scorpion', 10, 23, 11, 21, 'intense et passionné'], ['Sagittaire', 11, 22, 12, 21, 'aventurier et optimiste']];
    var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    dob.addEventListener('input', function () {
      var v = dob.value.split('-'); if (v.length < 3) return; var y = +v[0], m = +v[1], d = +v[2], sg = null;
      S.forEach(function (s) { if ((m === s[1] && d >= s[2]) || (m === s[3] && d <= s[4])) sg = s; });
      var cv = red(red(d) + red(m) + red(String(y).split('').reduce(function (a, c) { return a + +c; }, 0)));
      var key = ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2), out = $('#dob-out');
      Promise.all([PX.load('fetes'), PX.load('tops')]).then(function (r) {
        var fe = r[0][key] || [], tp = r[1][y] || [[], []];
        out.innerHTML = '<h2 style="margin:0 0 .6rem;font-size:1.5rem">' + d + ' ' + MOIS[m - 1] + ' ' + y + '</h2><dl class="def"><dt>Signe</dt><dd>' + sg[0] + ' (' + sg[5] + ')</dd><dt>Chemin de vie</dt><dd>' + cv + ' : ' + TXT[cv] + '</dd><dt>Fêtés ce jour</dt><dd>' + (fe.length ? fe.map(esc).join(', ') : 'Aucun prénom de notre sélection') + '</dd><dt>Top ' + y + '</dt><dd>Filles : ' + tp[0].map(esc).join(', ') + '<br>Garçons : ' + tp[1].map(esc).join(', ') + '</dd></dl><p><a class="btn" href="' + PX.url('annee/' + y + '/') + '">Voir les prénoms de ' + y + '</a></p><p class="muted" style="font-size:.9rem">Astrologie et numérologie : pour le plaisir.</p>';
      });
    });
  }
})();
