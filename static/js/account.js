/*! Prénomix – compte : connexion (e-mail ou Google), synchronisation, archives. */
(function () {
  'use strict';
  if (!window.PX) return;
  var CFG = (window.HC_CFG || {}).comptes || {}, KEYS = PX.KEYS, A = 'px:acct';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function get(k, d) { try { var v = ls(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }

  /* ---------- appels API ---------- */
  function api(path, method, body) {
    var o = { method: method || 'GET', credentials: 'same-origin', headers: { 'x-px': '1' } };
    if (body !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch('/api' + path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, body: j }; }); });
  }
  var Acc = PX.account = { available: !window.HC_PREVIEW && location.protocol === 'https:' || location.hostname === 'localhost' };
  Acc.email = function () { var a = get(A, null); return a && a.email || ''; };
  Acc.logged = function () { return !!Acc.email(); };

  /* ---------- archives ---------- */
  PX.archive = {
    list: function () { return get('px:archive', []); },
    add: function (label, data) { var a = get('px:archive', []); a.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), label: String(label).slice(0, 80), data: data }); PX.store.set('px:archive', a.slice(0, 60)); },
    remove: function (id) { PX.store.set('px:archive', get('px:archive', []).filter(function (x) { return x.id !== id; })); }
  };

  /* ---------- fusion local + serveur (on ne perd jamais rien) ---------- */
  function uniq(a) { var s = {}, o = []; a.forEach(function (x) { var k = typeof x === 'string' ? x : JSON.stringify(x); if (!s[k]) { s[k] = 1; o.push(x); } }); return o; }
  function newer(a, b) { var ta = a && (a.t || 0), tb = b && (b.t || 0); return tb > ta ? b : (a || b); }
  function merge(L, R) {
    var out = {}; R = R || {};
    KEYS.forEach(function (k) {
      var a = L[k], b = R[k];
      if (a == null) { if (b != null) out[k] = b; return; } if (b == null) { out[k] = a; return; }
      if (k === 'px:favs' || k === 'px:made') out[k] = uniq([].concat(a, b)).slice(0, 200);
      else if (k === 'px:lists') { var o = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (n) { o[n] = uniq([].concat(a[n] || [], b[n] || [])); }); out[k] = o; }
      else if (k === 'px:searches') out[k] = uniq([].concat(a, b)).slice(0, 40);
      else if (k === 'px:archive') { var m = {}; [].concat(a, b).forEach(function (x) { if (x && x.id) m[x.id] = x; }); out[k] = Object.keys(m).map(function (i) { return m[i]; }).sort(function (x, y) { return y.t - x.t; }).slice(0, 60); }
      else if (k === 'px:game') out[k] = { liked: uniq([].concat(a.liked || [], b.liked || [])), stars: uniq([].concat(a.stars || [], b.stars || [])), seen: uniq([].concat(a.seen || [], b.seen || [])).slice(0, 2000) };
      else out[k] = newer(a, b);
    });
    return out;
  }
  function localData() { var o = {}; KEYS.forEach(function (k) { var v = get(k, null); if (v != null) o[k] = v; }); return o; }
  function writeLocal(o) { KEYS.forEach(function (k) { if (o[k] != null) lsSet(k, JSON.stringify(o[k])); }); }

  /* ---------- synchronisation ---------- */
  var timer = null, busy = false;
  function push() {
    if (!Acc.logged()) return Promise.resolve(false);
    return api('/data', 'PUT', { data: localData() }).then(function (r) {
      if (r.status === 401) { lsDel(A); paint(); return false; }
      if (r.status === 200) { lsSet('px:sync', String(Date.now())); return true; } return false;
    }).catch(function () { return false; });
  }
  Acc.push = push;
  Acc.pull = function () {
    return api('/data').then(function (r) {
      if (r.status === 401) { lsDel(A); paint(); return false; } if (r.status !== 200) return false;
      writeLocal(merge(localData(), r.body.data)); return push().then(function () { PX.paintFavs && PX.paintFavs(); return true; });
    }).catch(function () { return false; });
  };
  PX.hooks.push(function () { if (!Acc.logged() || busy) return; clearTimeout(timer); timer = setTimeout(push, 2500); });

  /* ---------- étiquette dans la navigation ---------- */
  function paint() {
    var l = $('#acc-label'); if (!l) return; var e = Acc.email();
    l.textContent = e ? e.split('@')[0].slice(0, 12) : 'Mon espace';
  }
  paint();

  /* ---------- connexion, déconnexion, suppression ---------- */
  Acc.logout = function () {
    return push().then(function (ok) {
      if (!ok && !confirm('Vos dernières modifications n’ont pas pu être envoyées. Se déconnecter quand même ? (Elles seront perdues sur le serveur.)')) return false;
      return api('/logout', 'POST', {}).then(function () { KEYS.concat([A, 'px:sync']).forEach(lsDel); paint(); return true; });
    });
  };
  Acc.remove = function () {
    return api('/account/delete', 'POST', { confirm: 'SUPPRIMER' }).then(function (r) { return r.status === 200; });
  };
  Acc.sendLink = function (email, hp) { return api('/auth/email', 'POST', { email: email, website: hp || '' }); };
  Acc.verify = function (t) {
    return api('/auth/verify', 'POST', { t: t }).then(function (r) { if (r.status === 200) { lsSet(A, JSON.stringify({ email: r.body.email })); paint(); return Acc.pull().then(function () { return r; }); } return r; });
  };
  Acc.google = function (cred) {
    return api('/auth/google', 'POST', { credential: cred }).then(function (r) { if (r.status === 200) { lsSet(A, JSON.stringify({ email: r.body.email })); paint(); return Acc.pull().then(function () { return r; }); } return r; });
  };
  /* vérifie que la session est encore valable (une fois par ouverture de l'espace) */
  Acc.check = function () {
    if (!Acc.logged()) return Promise.resolve(false);
    return api('/me').then(function (r) { if (r.status === 200) return true; if (r.status === 401) { lsDel(A); paint(); } return false; }).catch(function () { return Acc.logged(); });
  };
  Acc.loadGoogle = function (cb) {
    if (!CFG.google || window.google && google.accounts) return cb && cb();
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = function () { cb && cb(); }; document.head.appendChild(s);
  };
  Acc.busy = function (v) { busy = v; };
})();
