(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  /* axes : 0 douceur(+)/caractère(-) · 1 original(+)/courant(-) · 2 éclatant(+)/sobre(-) · 3 tradition(+)/moderne(-) */
  var Q = [
    ['Un samedi idéal, c’est…', [['Un livre ou une balade au calme', [2, 0, -1, 1]], ['Des amis, une sortie improvisée', [0, 0, 2, -1]], ['Un projet créatif qui sort de l’ordinaire', [0, 2, 1, -1]], ['Une journée tranquille, rythmée comme d’habitude', [1, -1, -1, 2]]]],
    ['Face à un imprévu, vous…', [['Respirez et observez avant d’agir', [2, 0, -1, 1]], ['Improvisez, avec aplomb', [-1, 0, 2, -1]], ['Analysez les options une à une', [0, 0, -1, 1]], ['Demandez conseil à vos proches', [1, -1, 0, 1]]]],
    ['Dans un groupe, on dit de vous que vous êtes…', [['Discret et fiable', [1, -1, -2, 2]], ['Drôle et entraînant', [0, 0, 2, -1]], ['Original, un peu à part', [0, 2, 1, -1]], ['Bienveillant et rassurant', [2, -1, -1, 1]]]],
    ['Votre intérieur idéal ressemble à…', [['Une maison chaleureuse, plantes et bois', [2, 0, -1, 1]], ['Un loft design, très contemporain', [-1, 1, 1, -2]], ['Un lieu plein de souvenirs, de meubles de famille', [1, -1, -1, 2]], ['Un endroit unique, rempli de trouvailles', [0, 2, 1, 0]]]],
    ['Pour un voyage, vous choisissez…', [['Un endroit paisible, loin de la foule', [2, 1, -1, 0]], ['Une ville vibrante et ses surprises', [-1, 0, 2, -1]], ['Un pays que presque personne ne visite', [0, 2, 1, -1]], ['Un lieu chargé d’histoire et de culture', [1, -1, 0, 2]]]],
    ['Votre rapport aux règles et aux traditions ?', [['Elles me rassurent', [1, -2, -1, 2]], ['Je les respecte quand elles ont du sens', [1, -1, 0, 1]], ['Je préfère tracer ma propre voie', [-1, 2, 1, -2]], ['J’aime les réinventer', [0, 1, 1, -1]]]],
    ['Quand vous êtes en colère…', [['Je me retire et je laisse passer', [2, 0, -1, 0]], ['Ça se voit, puis ça passe vite', [-2, 0, 1, 0]], ['J’écris ou je réfléchis longuement', [1, 1, -1, 1]], ['J’en parle franchement', [-1, 0, 1, 0]]]],
    ['Quelle phrase vous ressemble le plus ?', [['« Doucement, mais sûrement. »', [2, -1, -1, 1]], ['« Qui ne tente rien n’a rien. »', [-1, 0, 2, -1]], ['« Pourquoi faire comme tout le monde ? »', [0, 2, 1, -1]], ['« Les classiques sont classiques pour une raison. »', [0, -2, -1, 2]]]],
    ['Une soirée parfaite…', [['Dîner à quelques-uns, conversation profonde', [1, 0, -1, 1]], ['Fête avec beaucoup de monde', [-1, -1, 2, -1]], ['Soirée jeux ou cinéma à la maison', [2, 0, -2, 0]], ['Concert ou spectacle que personne ne connaît', [0, 2, 1, -1]]]],
    ['Votre style vestimentaire ?', [['Simple et intemporel', [1, -1, -2, 2]], ['Coloré, il se remarque', [0, 1, 2, -1]], ['Confortable avant tout', [2, 0, -1, 0]], ['Vintage ou décalé', [0, 2, 1, 1]]]],
    ['Sur un prénom, vous cherchez avant tout…', [['Qu’il soit facile à porter et à dire', [1, -2, -1, 0]], ['Qu’il ait de la personnalité', [-1, 1, 2, 0]], ['Qu’il porte une histoire', [1, 0, 0, 2]], ['Qu’il soit rare, presque inédit', [0, 2, 1, -1]]]],
    ['Imaginez-le adulte : on l’entend…', [['Murmurer des choses justes', [2, 0, -1, 1]], ['Rire à pleine voix', [-1, 0, 2, 0]], ['Défendre une idée originale', [-1, 2, 1, -1]], ['Raconter une longue histoire', [1, 0, 0, 2]]]]
  ];
  var AXN = [['Caractère', 'Douceur'], ['Courant', 'Rare'], ['Sobre', 'Éclatant'], ['Moderne', 'Tradition']];
  var ORIG = [['', 'Peu importe'], ['hebraique', 'Hébraïque'], ['latine', 'Latine'], ['grecque', 'Grecque'], ['germanique', 'Germanique'], ['celtique', 'Celtique'], ['arabe', 'Arabe'], ['anglaise', 'Anglo-saxonne'], ['slave', 'Slave'], ['italienne', 'Italienne'], ['espagnole', 'Espagnole'], ['scandinave', 'Scandinave']];
  var PR = [
    ['Pour qui ?', [['f', 'Une fille'], ['m', 'Un garçon'], ['', 'Peu importe']], 'g'],
    ['Quelle longueur ?', [['c', 'Court (5 lettres ou moins)'], ['m', 'Moyen (6 à 7 lettres)'], ['l', 'Long (8 lettres ou plus)'], ['', 'Peu importe']], 'len'],
    ['Prénom composé ?', [['0', 'Non, un seul prénom'], ['1', 'Oui, composé'], ['', 'Peu importe']], 'co'],
    ['Une origine qui vous attire ?', ORIG, 'or']
  ];
  var ans = [], pr = {}, step = -1, names = null;
  function show(id) { ['qz-intro', 'qz-run', 'qz-res'].forEach(function (i) { $('#' + i).hidden = i !== id; }); }
  function render() {
    var n = Q.length + PR.length; $('#qz-prog').style.width = (step / n * 100) + '%';
    $('#qz-step').textContent = step < Q.length ? 'Question ' + (step + 1) + ' sur ' + Q.length : 'Vos critères pratiques ' + (step - Q.length + 1) + '/' + PR.length;
    var q = step < Q.length ? Q[step] : PR[step - Q.length];
    $('#qz-q').textContent = q[0]; $('#qz-back').hidden = step === 0;
    $('#qz-opts').innerHTML = q[1].map(function (o, i) { return '<button type="button" data-i="' + i + '">' + PX.esc(o[1] !== undefined && typeof o[1] === 'string' ? o[1] : o[0]) + '</button>'; }).join('');
  }
  $('#qz-opts').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var i = +b.dataset.i;
    if (step < Q.length) ans[step] = Q[step][1][i][1]; else { var p = PR[step - Q.length]; pr[p[2]] = p[1][i][0]; }
    step++; if (step >= Q.length + PR.length) finish(); else render();
  });
  $('#qz-back').addEventListener('click', function () { if (step > 0) { step--; render(); } });
  $('#qz-start').addEventListener('click', function () { PX.names().then(function (a) { names = a; features(); step = 0; show('qz-run'); render(); }); });

  /* caractéristiques mesurables de chaque prénom */
  function features() {
    if (names.f) return;
    var SOFT = 'oumnlbwv', SHARP = 'ktpqxzci', RARE = 'yzxkwç';
    names.forEach(function (o) {
      var t = o.k, s = 0, h = 0, r = 0, i;
      for (i = 0; i < t.length; i++) { if (SOFT.indexOf(t[i]) >= 0) s++; if (SHARP.indexOf(t[i]) >= 0) h++; if (RARE.indexOf(t[i]) >= 0) r++; }
      var low = o.d.toLowerCase(); if (/ph|th|ae|ë|ï|ü/.test(low)) r++;
      o.f0 = (s - h) / Math.max(t.length, 1); o.f2 = r / Math.max(t.length, 1) * 3 + (o.sy >= 3 ? .15 : 0) + (o.tr === 'hausse' ? .1 : 0);
      o.f1 = -Math.log(o.r + 1);
      o.f3 = (2024 - o.pk) / 124 + (o.st.indexOf('i') >= 0 ? .4 : 0) + (o.st.indexOf('r') >= 0 ? .2 : 0) - (o.st.indexOf('n') >= 0 ? .4 : 0);
    });
    [0, 1, 2, 3].forEach(function (a) {
      var sorted = names.filter(function (o) { return o.r >= 150; }).map(function (o) { return o['f' + a]; }).sort(function (x, y) { return x - y; }), n = sorted.length;
      var cache = {};
      names.forEach(function (o) { var v = o['f' + a], lo = 0, hi = n; while (lo < hi) { var m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; } o['p' + a] = lo / n * 2 - 1; });
    });
    names.f = true;
  }
  function profile() {
    var u = [0, 0, 0, 0], mx = [0, 0, 0, 0];
    ans.forEach(function (v, qi) { for (var a = 0; a < 4; a++) { u[a] += v[a]; } });
    Q.forEach(function (q) { for (var a = 0; a < 4; a++) { var m = 0; q[1].forEach(function (o) { m = Math.max(m, Math.abs(o[1][a])); }); mx[a] += m; } });
    return u.map(function (x, a) { return Math.max(-1, Math.min(1, x / (mx[a] * .6))); });
  }
  var WORD = [['tonique', 'doux'], ['classique', 'original'], ['sobre', 'audacieux'], ['tourné vers l’avenir', 'attaché aux racines']];
  function label(u) {
    var idx = [0, 1, 2, 3].sort(function (a, b) { return Math.abs(u[b]) - Math.abs(u[a]); }).slice(0, 2);
    var w = idx.map(function (a) { return Math.abs(u[a]) < .2 ? null : WORD[a][u[a] > 0 ? 1 : 0]; }).filter(Boolean);
    if (!w.length) return 'Équilibré';
    var s = w.join(' et '); return s.charAt(0).toUpperCase() + s.slice(1);
  }
  var WHY = [['des sonorités plus vives', 'des sonorités douces'], ['un prénom très courant', 'un prénom peu courant'], ['une écriture sobre', 'une écriture ou des sons éclatants'], ['une couleur moderne', 'un ancrage dans la tradition']];
  function finish() {
    var u = profile(), res = names.filter(function (o) {
      if (o.r < 150) return false;
      var g = pr.g; if (g === 'f' && o.g !== 'f' && o.g !== 'pf' && o.g !== 'x') return false; if (g === 'm' && o.g !== 'm' && o.g !== 'pm' && o.g !== 'x') return false;
      var l = pr.len; if (l === 'c' && o.len > 5) return false; if (l === 'm' && (o.len < 6 || o.len > 7)) return false; if (l === 'l' && o.len < 8) return false;
      if (pr.co === '0' && o.co) return false; if (pr.co === '1' && !o.co) return false;
      if (pr.or && o.or !== pr.or) return false; return true;
    });
    var w = u.map(function (x) { return .35 + Math.abs(x); }), sw = w.reduce(function (a, b) { return a + b; }, 0);
    res.forEach(function (o) { var d = 0; for (var a = 0; a < 4; a++) d += w[a] * Math.abs(u[a] - o['p' + a]); o.sc = 1 - d / sw / 2; o.ok = []; for (a = 0; a < 4; a++) if (Math.abs(u[a]) > .3 && Math.abs(u[a] - o['p' + a]) < .4) o.ok.push(WHY[a][u[a] > 0 ? 1 : 0]); });
    res.sort(function (a, b) { return b.sc - a.sc; });
    var top = res.slice(0, 12), lab = label(u);
    PX.store.set('px:quiz', { t: Date.now(), label: lab, u: u, top: top.map(function (o) { return o.s; }) });
    var h = '<div class="qz-bar" aria-hidden="true"><i style="width:100%"></i></div><div class="item-row" style="border:0"><h2 style="margin:.2rem 0">Votre profil : ' + PX.esc(lab) + '</h2><button type="button" class="btn ghost small" id="qz-again0">↺ Refaire le quiz</button></div>';
    h += '<div>' + u.map(function (x, a) { return '<div class="axis"><span>' + AXN[a][0] + '</span><div class="tr"><i style="left:' + Math.round((x + 1) / 2 * 100) + '%"></i></div><span>' + AXN[a][1] + '</span></div>'; }).join('') + '</div>';
    if (!top.length) h += '<p class="callout">Aucun prénom ne répond à tous vos critères pratiques. Reprenez le quiz avec des choix plus larges.</p>';
    else {
      h += '<h3>Vos 3 prénoms en une</h3><div class="podium">' + top.slice(0, 3).map(function (o, i) { var g = PX.G[o.g];
        return '<article class="pod ' + g[1] + '"><span class="pod-rank">' + (i + 1) + '</span>' + PX.blocks(o.d, 'md') + '<p class="muted" style="margin:.2rem 0">' + g[0] + ' · ' + PX.RA[o.ra] + ' · affinité ' + Math.round(o.sc * 100) + ' %</p><p class="why" style="margin:0">' + (o.ok.length ? 'Pour ' + PX.esc(o.ok.join(', ')) : 'Proche de votre profil') + '</p><p class="pod-btns"><a class="btn small" href="' + PX.pageUrl(o) + '">Voir la fiche</a><button type="button" class="btn small ghost" data-fav="' + o.s + '" aria-pressed="false">♥ Ajouter aux favoris</button></p></article>'; }).join('') + '</div>';
      if (top.length > 3) h += '<h3>Les suivants</h3><ul class="namegrid">' + top.slice(3).map(function (o) { return PX.ncard(o, '<small class="why">' + (o.ok.length ? 'Pour ' + PX.esc(o.ok.join(', ')) : 'Proche de votre profil') + '</small><small class="num">Affinité ' + Math.round(o.sc * 100) + ' %</small>'); }).join('') + '</ul>';
    }
    h += '<p><button type="button" class="btn" id="qz-again">Refaire le quiz</button> <a class="btn ghost" href="' + PX.url('mon-espace/') + '#res">Retrouver mes résultats</a> ' + (top.length > 1 ? '<a class="btn ghost" href="' + PX.url('comparer/') + '?n=' + top.slice(0, 5).map(function (o) { return o.s; }).join(',') + '">Comparer les 5 premiers</a>' : '') + '</p><p class="muted" style="font-size:.9rem">Affinité : proximité entre votre profil et les caractéristiques du prénom. Ce n’est pas une prédiction.</p>';
    $('#qz-res').innerHTML = h + '<p><button type="button" class="btn ghost small" id="qz-arch">' + PX.ico('archive') + ' Archiver ce résultat</button></p>'; show('qz-res'); var qa = $('#qz-arch'); if (qa) qa.onclick = function () { if (PX.archive) { PX.archive.add('Quiz : ' + lab, { top: top.map(function (o) { return o.s; }) }); PX.toast('Archivé dans Mon espace'); } }; var qp = $('#qz-partner'); if (qp) qp.hidden = false; PX.paintFavs(); if (top.length) PX.confetti();
    PX.track('quiz_termine');
    function again() { ans = []; pr = {}; step = 0; show('qz-run'); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    $('#qz-again').addEventListener('click', again); $('#qz-again0').addEventListener('click', again);
  }
})();
