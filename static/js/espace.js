(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var names = null, S = PX.store;
  function card(o, extra) { return PX.ncard(o, extra, true); }
  function tabs() {
    $$('#tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('#tabs button').forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); });
        $$('[data-p]').forEach(function (p) { p.hidden = p.dataset.p !== b.dataset.t; });
        history.replaceState(null, '', '#' + b.dataset.t);
      });
    });
    var h = location.hash.slice(1), t = h && $('#tabs button[data-t="' + h + '"]'); if (t) t.click();
  }
  function favs() {
    var a = PX.favs(), list = $('#fav-list'), lists = S.get('px:lists', {}), keys = Object.keys(lists);
    $('#c-fav').textContent = a.length ? '(' + a.length + ')' : '';
    list.innerHTML = a.map(function (s) {
      var o = names.by[s]; if (!o) return '';
      var sel = keys.length ? '<select data-addto="' + s + '" aria-label="Ajouter ' + PX.esc(o.d) + ' à une liste" style="margin-top:.3rem"><option value="">Ajouter à une liste…</option>' + keys.map(function (k) { return '<option>' + PX.esc(k) + '</option>'; }).join('') + '</select>' : '';
      return card(o, '<button type="button" class="fav" data-fav="' + s + '" aria-pressed="true" aria-label="Retirer ' + PX.esc(o.d) + '">' + PX.ico('heart') + '</button>' + sel);
    }).join('');
    $('#fav-empty').hidden = !!a.length; $('#fav-compare').hidden = !a.length; $('#fav-clear').hidden = !a.length; $('#fav-arch').hidden = !a.length;
    $('#fav-compare').href = PX.url('comparer/') + '?n=' + a.slice(0, 5).join(',');
  }
  function lists() {
    var L = S.get('px:lists', {}), out = $('#l-out'), keys = Object.keys(L);
    out.innerHTML = keys.length ? keys.map(function (k) {
      var items = L[k].map(function (s) { return names.by[s]; }).filter(Boolean);
      return '<div class="panel" style="margin:1rem 0"><div class="item-row" style="border:0"><h3 style="margin:0">' + PX.esc(k) + ' <span class="muted">(' + items.length + ')</span></h3><span>' + (items.length > 1 ? '<a class="btn small" href="' + PX.url('comparer/') + '?n=' + items.slice(0, 5).map(function (o) { return o.s; }).join(',') + '">Comparer</a> ' : '') + '<button type="button" class="btn ghost small" data-dellist="' + PX.esc(k) + '">Supprimer la liste</button></span></div>' +
        (items.length ? '<ul class="namegrid">' + items.map(function (o) { return card(o, '<button type="button" class="fav" data-rm="' + PX.esc(k) + '|' + o.s + '" aria-label="Retirer ' + PX.esc(o.d) + ' de la liste">✕</button>'); }).join('') + '</ul>' : '<p class="muted">Liste vide : ajoutez-y des prénoms depuis l’onglet Favoris.</p>') + '</div>';
    }).join('') : '<p class="callout">Pas encore de liste. Créez-en une ci-dessus, puis ajoutez-y vos favoris.</p>';
  }
  function searches() {
    var a = S.get('px:searches', []), out = $('#s-out');
    out.innerHTML = a.length ? '<div>' + a.map(function (x, i) { return '<div class="item-row"><span><a href="' + PX.url('explorer/') + '?' + PX.esc(x.q) + '"><b>' + PX.esc(x.n) + '</b></a> <span class="muted">· ' + PX.nb(x.c) + ' prénoms le ' + new Date(x.t).toLocaleDateString('fr-FR') + '</span></span><button type="button" class="btn ghost small" data-delsearch="' + i + '">Supprimer</button></div>'; }).join('') + '</div>' : '<p class="callout">Aucune recherche enregistrée. Dans l’explorateur, réglez vos critères puis touchez « Enregistrer cette recherche ».</p>';
  }
  function results() {
    var q = S.get('px:quiz', null), d = S.get('px:duo', null), g = S.get('px:game', { liked: [], stars: [] }), h = '';
    h += '<h2 style="font-size:1.3rem">Quiz « quel prénom vous ressemble ? »</h2>';
    h += q ? '<p>Votre profil : <b>' + PX.esc(q.label) + '</b> (' + new Date(q.t).toLocaleDateString('fr-FR') + ')</p><ul class="namegrid">' + q.top.map(function (s) { return names.by[s] ? card(names.by[s]) : ''; }).join('') + '</ul><p><a class="btn small ghost" href="' + PX.url('quiz/') + '">Refaire le quiz</a></p>' : '<p class="callout">Pas encore de résultat. <a href="' + PX.url('quiz/') + '">Faire le quiz</a></p>';
    h += '<h2 style="font-size:1.3rem">Jeu à deux</h2>';
    h += d && d.match ? '<p>Dernière partie : <b>' + d.match.length + ' prénom(s) en commun</b>' + (d.pct != null ? ', compatibilité ' + d.pct + ' %' : '') + '.</p><ul class="namegrid">' + d.match.map(function (s) { return names.by[s] ? card(names.by[s]) : ''; }).join('') + '</ul>' : '<p class="callout">Pas encore de partie terminée. <a href="' + PX.url('choisir/') + '">Lancer une partie à deux</a></p>';
    h += '<h2 style="font-size:1.3rem">Mes coups de cœur du mode libre</h2>';
    h += g.liked && g.liked.length ? '<ul class="namegrid">' + g.liked.map(function (s) { return names.by[s] ? card(names.by[s]) : ''; }).join('') + '</ul>' : '<p class="muted">Aucun pour l’instant.</p>';
    h += '<p style="margin-top:1rem"><button type="button" class="btn ghost small" data-arch="all">' + PX.ico('archive') + ' Archiver mes résultats actuels</button></p>';
    var mk = S.get('px:made', []);
    h += '<h2 style="font-size:1.3rem">Mes prénoms inventés</h2>';
    h += mk.length ? '<p>' + mk.map(function (w) { return '<a class="tag" href="' + PX.url('numerologie/') + '?p=' + encodeURIComponent(w) + '">' + PX.esc(w.charAt(0).toUpperCase() + w.slice(1)) + '</a>'; }).join(' ') + '</p><p><a class="btn small ghost" href="' + PX.url('creer/') + '">Inventer d’autres prénoms</a></p>' : '<p class="muted">Aucun. <a href="' + PX.url('creer/') + '">Créer un prénom original</a></p>';
    $('#r-out').innerHTML = h;
  }
  function arch() {
    var a = PX.archive.list(), out = $('#a-out'); $('#c-arch').textContent = a.length ? '(' + a.length + ')' : '';
    out.innerHTML = a.length ? a.map(function (x) { var d = x.data || {}, ids = d.favs || d.match || d.liked || d.from || (d.top) || (d.winner ? [d.winner] : []) || []; var chips = ids.slice(0, 24).map(function (s) { var o = names.by[s]; return o ? '<a class="tag ' + PX.G[o.g][1] + '" href="' + PX.pageUrl(o) + '">' + PX.esc(o.d) + '</a>' : ''; }).join(' '); return '<div class="panel" style="margin-bottom:.8rem"><div class="item-row" style="border:0"><span><b>' + PX.esc(x.label) + '</b> <span class="muted">· ' + new Date(x.t).toLocaleDateString('fr-FR') + '</span></span><span><button type="button" class="btn ghost small" data-restore="' + x.id + '">Restaurer</button> <button type="button" class="btn ghost small" data-delarch="' + x.id + '">' + PX.ico('trash') + ' Supprimer</button></span></div><p style="margin:.6rem 0 0">' + (chips || '<span class="muted">Aucun prénom dans cette archive.</span>') + '</p></div>'; }).join('') : '<p class="callout">Aucune archive. Dans Favoris ou Résultats, touchez « Archiver » pour garder une photo de vos choix.</p>';
  }
  function all() { favs(); lists(); searches(); results(); arch(); PX.paintFavs(); if ($('#acc-sum')) summary(); }
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-fav]'))) { setTimeout(favs, 0); return; }
    if ((t = e.target.closest('[data-rm]'))) { var p = t.dataset.rm.split('|'), L = S.get('px:lists', {}); L[p[0]] = (L[p[0]] || []).filter(function (s) { return s !== p[1]; }); S.set('px:lists', L); all(); }
    if ((t = e.target.closest('[data-dellist]'))) { if (!confirm('Supprimer la liste « ' + t.dataset.dellist + ' » ? Les prénoms restent dans vos favoris.')) return; var L2 = S.get('px:lists', {}); delete L2[t.dataset.dellist]; S.set('px:lists', L2); all(); }
    if ((t = e.target.closest('[data-delarch]'))) { PX.archive.remove(t.dataset.delarch); arch(); return; }
    if ((t = e.target.closest('[data-restore]'))) { var it = PX.archive.list().filter(function (x) { return x.id === t.dataset.restore; })[0]; if (!it) return; var d = it.data || {}; if (d.favs) { var f = PX.favs(); d.favs.forEach(function (s) { if (f.indexOf(s) < 0) f.push(s); }); S.set('px:favs', f.slice(0, 200)); } if (d.liked) { var g = S.get('px:game', { liked: [], stars: [], seen: [] }); d.liked.forEach(function (s) { if (g.liked.indexOf(s) < 0) g.liked.push(s); }); S.set('px:game', g); } PX.toast('Archive restaurée dans vos favoris et listes'); all(); return; }
    if ((t = e.target.closest('[data-arch]'))) { var q = S.get('px:quiz', null), du = S.get('px:duo', null), gm = S.get('px:game', { liked: [] }); PX.archive.add('Résultats du ' + new Date().toLocaleDateString('fr-FR'), { top: q ? q.top : [], match: du && du.match || [], liked: gm.liked || [] }); PX.toast('Résultats archivés'); all(); return; }
    if ((t = e.target.closest('[data-delsearch]'))) { var a = S.get('px:searches', []); a.splice(+t.dataset.delsearch, 1); S.set('px:searches', a); searches(); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target.closest('[data-addto]'); if (!t || !t.value) return;
    var L = S.get('px:lists', {}); L[t.value] = L[t.value] || []; if (L[t.value].indexOf(t.dataset.addto) < 0) L[t.value].push(t.dataset.addto); S.set('px:lists', L); PX.toast('Ajouté à « ' + t.value + ' »'); all();
  });
  $('#l-add').addEventListener('click', function () {
    var n = $('#l-name').value.trim(); if (!n) return; var L = S.get('px:lists', {}); if (!L[n]) L[n] = []; S.set('px:lists', L); $('#l-name').value = ''; all();
  });
  $('#fav-arch').addEventListener('click', function () { var f = PX.favs(); if (!f.length) return; PX.archive.add('Favoris du ' + new Date().toLocaleDateString('fr-FR') + ' (' + f.length + ')', { favs: f }); PX.toast('Sélection archivée'); all(); });
  $('#fav-clear').addEventListener('click', function () { if (confirm('Retirer tous vos favoris ?')) { S.set('px:favs', []); all(); } });
  $('#exp').addEventListener('click', function () { backup(); });
  $('#imp').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { var o = JSON.parse(r.result); if (o.app !== 'prenomix') throw 0; PX.KEYS.forEach(function (k) { if (o[k] != null) S.set(k, o[k]); }); PX.toast('Sauvegarde importée'); all(); } catch (x) { PX.toast('Fichier non reconnu'); } };
    r.readAsText(f);
  });
  function backup() {
    var o = { app: 'prenomix', v: 1, t: Date.now() }; PX.KEYS.forEach(function (k) { o[k] = S.get(k, null); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], { type: 'application/json' })); a.download = 'prenomix-sauvegarde.json'; document.body.appendChild(a); a.click(); a.remove();
  }
  var oo = $('#optout'); if (oo) { try { oo.checked = localStorage.getItem('px:optout') === '1'; } catch (x) {} oo.addEventListener('change', function () { try { if (oo.checked) localStorage.setItem('px:optout', '1'); else localStorage.removeItem('px:optout'); } catch (x) {} PX.toast(oo.checked ? 'Mesure d’audience désactivée sur cet appareil' : 'Mesure d’audience réactivée'); }); }
  function summary() {
    var f = PX.favs().length, l = Object.keys(S.get('px:lists', {})).length, r = S.get('px:searches', []).length, q = S.get('px:quiz', null) ? 1 : 0, m = (S.get('px:made', []) || []).length;
    $('#acc-sum').textContent = f + ' favori(s), ' + l + ' liste(s), ' + r + ' recherche(s) enregistrée(s), ' + (q ? 'un résultat de quiz' : 'pas de résultat de quiz') + ', ' + m + ' prénom(s) inventé(s).';
  }
  function wipeLocal(keys) { keys.forEach(function (k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (x) {} }); }
  $('#logout').addEventListener('click', function () {
    var acc = PX.account;
    if (acc.logged()) { if (!confirm('Vous déconnecter ? Vos données restent dans votre compte et seront retirées de cet appareil.')) return; acc.logout().then(function (ok) { if (ok) { all(); summary(); authUi(); PX.toast('Déconnecté'); } }); return; }
    if (!confirm('Télécharger une sauvegarde puis retirer votre espace de cet appareil ?')) return;
    backup(); wipeLocal(PX.KEYS); all(); summary(); PX.toast('Déconnecté : votre sauvegarde a été téléchargée');
  });
  $('#delete-all').addEventListener('click', function () {
    var acc = PX.account, logged = acc.logged();
    if (!confirm('Supprimer définitivement votre compte et toutes vos données' + (logged ? ', y compris sur nos serveurs' : ' sur cet appareil') + ' ?\nCette action est irréversible : aucune sauvegarde ne sera conservée.')) return;
    var local = function () {
      wipeLocal(PX.ALLKEYS); try { localStorage.setItem('px:optout', '1'); } catch (x) {}
      var done = function () { all(); summary(); authUi(); $('#optout').checked = true; PX.toast('Compte et données supprimés'); };
      var jobs = [];
      try { if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (x) {}
      try { if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (x) {}
      Promise.all(jobs).then(done, done);
    };
    if (!logged) { local(); return; }
    acc.remove().then(function (ok) { if (!ok) { PX.toast('Suppression impossible pour l’instant : réessayez'); return; } local(); });
  });
  /* ---------- compte : connexion, e-mail de confirmation, Google ---------- */
  function authUi() {
    var acc = PX.account, on = acc.logged(), off = !acc.available;
    $('#auth-in').hidden = !on; $('#auth-out').hidden = on || off || !(((window.HC_CFG || {}).comptes || {}).actif); $('#auth-off').hidden = on || !off;
    if (on) { $('#acc-mail').textContent = acc.email(); $('#acc-av').textContent = acc.email().charAt(0).toUpperCase(); }
    var n = $('#acc-note'); if (n) n.hidden = false;
  }
  function startGoogle() {
    var id = ((window.HC_CFG || {}).comptes || {}).google; if (!id || PX.account.logged()) return;
    PX.account.loadGoogle(function () {
      if (!window.google || !google.accounts) return; $('#g-wrap').hidden = false;
      google.accounts.id.initialize({ client_id: id, callback: function (r) { PX.account.google(r.credential).then(function (x) { if (x.status === 200) { PX.toast('Connecté avec Google'); all(); summary(); authUi(); } else PX.toast('Connexion Google refusée'); }); }, ux_mode: 'popup', auto_select: false });
      google.accounts.id.renderButton($('#g-btn'), { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'fr', width: 280 });
    });
  }
  var mf = $('#mail-form');
  if (mf) mf.addEventListener('submit', function (e) {
    e.preventDefault(); var em = $('#mail-in').value.trim(), msg = $('#mail-msg'), btn = $('#mail-go');
    msg.className = 'form-msg'; if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em)) { msg.className = 'form-msg err'; msg.textContent = 'Cette adresse e-mail ne semble pas valide.'; return; }
    btn.disabled = true; msg.textContent = 'Envoi…';
    PX.account.sendLink(em, $('#mail-hp').value).then(function (r) {
      btn.disabled = false;
      if (r.status === 200) { msg.className = 'form-msg ok'; msg.textContent = 'C’est envoyé : ouvrez le message de Prénomix et touchez « Me connecter » (pensez aux courriers indésirables).'; if (r.body.dev_link) { msg.innerHTML += ' <a href="' + PX.esc(r.body.dev_link) + '">Lien de test</a>'; } }
      else if (r.status === 429) { msg.className = 'form-msg err'; msg.textContent = 'Trop de demandes : réessayez dans une heure.'; }
      else if (r.status === 404 || r.status === 405) { msg.className = 'form-msg err'; msg.textContent = 'Les comptes ne sont pas encore activés sur ce site.'; }
      else if (r.status === 503) { msg.className = 'form-msg err'; msg.textContent = 'L’envoi d’e-mails n’est pas encore activé sur ce site.'; }
      else { msg.className = 'form-msg err'; msg.textContent = 'Adresse refusée. Vérifiez-la et réessayez.'; }
    }).catch(function () { btn.disabled = false; msg.className = 'form-msg err'; msg.textContent = 'Impossible de joindre le serveur. Vérifiez votre connexion.'; });
  });
  var al = $('#acc-logout'); if (al) al.addEventListener('click', function () { $('#logout').click(); });
  var as = $('#acc-sync'); if (as) as.addEventListener('click', function () { PX.account.pull().then(function (ok) { PX.toast(ok ? 'Synchronisé' : 'Synchronisation impossible'); all(); summary(); }); });
  function boot() {
    var t = new URLSearchParams(location.search).get('login');
    if (t) {
      history.replaceState(null, '', location.pathname + '#account');
      PX.account.verify(t).then(function (r) { if (r.status === 200) PX.toast('Adresse confirmée, vous êtes connecté·e'); else PX.toast('Lien expiré ou déjà utilisé : demandez-en un nouveau'); all(); summary(); authUi(); });
    }
    authUi(); PX.account.check().then(function (ok) { authUi(); if (ok) PX.account.pull().then(function () { all(); summary(); }); }); startGoogle();
  }
  PX.names().then(function (a) { names = a; tabs(); all(); boot(); });
})();
