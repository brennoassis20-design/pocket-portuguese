/* Pocket Portuguese - liberacao de pacotes (camada plugavel).
   Interface: PPAccess.getEntitlements() -> Promise<{core,rio-slang,love-family,carnaval,complete}>
              PPAccess.startCheckout(productId) -> Promise<{opened:boolean, reason?:string}>
   Modo TESTE (CONFIG.API_BASE vazio): localStorage + ?unlock=rio-slang,complete na URL, sem login.
   Modo REAL (API_BASE preenchido): login por link no e-mail (POST /api/pp/login-link), sessao Supabase guardada
   em localStorage, GET /api/pp/entitlements com Bearer, cache offline, checkout por /api/pp/checkout. */
(function () {
  var CFG = window.PP_CONFIG;
  var KEY = 'pp_entitlements', SESS = 'pp_session', CACHE = 'pp_ent_cache';
  var PACKS = ['rio-slang', 'love-family', 'carnaval'];
  var IDS = PACKS.concat(['complete']);
  var API = (CFG.API_BASE || '').replace(/\/+$/, '');
  var apiMode = !!API;

  function jget(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function jset(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function now() { return Math.floor(Date.now() / 1000); }
  function authError(msg) { var e = new Error(msg || 'auth'); e.code = 'auth'; return e; }

  /* ---------- modo teste ---------- */
  function fromUrl() {
    var out = {};
    try {
      var v = new URLSearchParams(location.search).get('unlock');
      if (v) v.split(',').forEach(function (s) { s = s.trim(); if (IDS.indexOf(s) > -1) out[s] = true; });
    } catch (e) {}
    return out;
  }
  function testEntitlements() {
    var s = jget(KEY) || {}, u = fromUrl(), r = { core: true };
    IDS.forEach(function (id) { r[id] = !!(s[id] || u[id]); });
    if (r.complete) PACKS.forEach(function (id) { r[id] = true; });
    return r;
  }

  /* ---------- sessao (modo real) ---------- */
  function session() { return jget(SESS); }
  function emailFromToken(t) {
    try { var p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return p.email || ''; } catch (e) { return ''; }
  }
  function userEmail() { var s = session(); return s ? (s.email || emailFromToken(s.access_token)) : ''; }
  // Chamar UMA vez no boot: le #access_token=... do retorno do link magico, guarda e limpa a URL.
  // Retorna {status:'session'|'error'|'none', message?}
  function captureFromUrl() {
    var h = location.hash || '';
    if (!apiMode || h.indexOf('access_token=') < 0 && h.indexOf('error') < 0) return { status: 'none' };
    var q = new URLSearchParams(h.replace(/^#\/?/, ''));
    var clean = function () { try { history.replaceState(null, '', location.pathname + location.search + '#/'); } catch (e) {} };
    if (q.get('access_token')) {
      var exp = parseInt(q.get('expires_at'), 10) || (now() + (parseInt(q.get('expires_in'), 10) || 3600));
      var tok = q.get('access_token');
      jset(SESS, { access_token: tok, refresh_token: q.get('refresh_token') || '', expires_at: exp, email: emailFromToken(tok) });
      clean();
      return { status: 'session' };
    }
    if (q.get('error') || q.get('error_code')) {
      clean();
      return { status: 'error', message: 'That sign-in link expired or was already used. Enter your e-mail to get a new one.' };
    }
    return { status: 'none' };
  }
  function refreshSession() {
    var s = session();
    if (!s || !s.refresh_token || !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY) return Promise.reject(authError());
    return fetch(CFG.SUPABASE_URL.replace(/\/+$/, '') + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.SUPABASE_ANON_KEY }, body: JSON.stringify({ refresh_token: s.refresh_token })
    }).then(function (r) { if (!r.ok) throw authError(); return r.json(); }).then(function (j) {
      if (!j.access_token) throw authError();
      jset(SESS, { access_token: j.access_token, refresh_token: j.refresh_token || s.refresh_token, expires_at: now() + (j.expires_in || 3600), email: emailFromToken(j.access_token) || s.email });
    });
  }
  function validToken() {
    var s = session();
    if (!s) return Promise.reject(authError());
    if (s.expires_at && s.expires_at < now() + 30) return refreshSession().then(function () { return session().access_token; });
    return Promise.resolve(s.access_token);
  }
  function signOut() { localStorage.removeItem(SESS); localStorage.removeItem(CACHE); }

  /* ---------- API ---------- */
  function toEnt(j) {
    var r = { core: !!j.core, 'rio-slang': !!j.rio_slang, 'love-family': !!j.love_family, carnaval: !!j.carnaval, complete: !!j.complete };
    if (r.complete) PACKS.forEach(function (id) { r[id] = true; });
    return r;
  }
  function fetchEnt(token) {
    return fetch(API + '/api/pp/entitlements', { headers: { Authorization: 'Bearer ' + token } });
  }
  // Retorna as permissoes. Erro com .code === 'auth' = precisa entrar de novo. Sem rede = usa o cache guardado.
  function getEntitlements() {
    if (!apiMode) return Promise.resolve(testEntitlements());
    return validToken().then(function (tok) {
      return fetchEnt(tok).then(function (r) {
        if (r.status === 401) return refreshSession().then(function () { return fetchEnt(session().access_token); }).then(function (r2) { if (r2.status === 401) throw authError(); return r2; });
        return r;
      });
    }).then(function (r) {
      if (!r.ok) throw new Error('server ' + r.status);
      return r.json();
    }).then(function (j) { var e = toEnt(j); jset(CACHE, e); e._source = 'server'; return e; })
      .catch(function (err) {
        if (err && err.code === 'auth') { signOut(); throw err; }
        var c = jget(CACHE); // offline ou servidor fora: usa o ultimo resultado
        if (session()) { var e = c || { core: true, 'rio-slang': false, 'love-family': false, carnaval: false, complete: false }; e._source = 'cache'; return e; }
        throw err;
      });
  }
  // Login por codigo de 6 digitos do e-mail: POST /api/pp/verify-code {email, code} -> {access_token, refresh_token, expires_at}
  function verifyCode(email, code) {
    return fetch(API + '/api/pp/verify-code', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, code: code }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.access_token) {
          var e = new Error(j.error || 'bad-code'); e.code = r.status === 429 ? 'rate-limit' : r.status >= 500 ? 'server' : 'bad-code'; throw e;
        }
        var tok = j.access_token;
        jset(SESS, { access_token: tok, refresh_token: j.refresh_token || '', expires_at: parseInt(j.expires_at, 10) || (now() + (parseInt(j.expires_in, 10) || 3600)), email: emailFromToken(tok) || email });
      }); });
  }
  function requestLoginLink(email) {
    return fetch(API + '/api/pp/login-link', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Could not send the link.'); return j; }); });
  }
  function fallbackCheckout(productId) {
    var url = (CFG.CHECKOUT_URLS || {})[productId];
    if (!url || /\[CAKTO_URL_/.test(url)) return '';
    return url + (url.indexOf('?') > -1 ? '&' : '?') + 'utm_source=app&utm_medium=in_app&utm_campaign=' + encodeURIComponent(productId);
  }
  function openUrl(url, w) {
    if (w && !w.closed) { w.location.href = url; return; }
    if (!window.open(url, '_blank', 'noopener')) location.href = url;
  }
  function startCheckout(productId) {
    if (!apiMode) {
      var u = fallbackCheckout(productId);
      if (!u) return Promise.resolve({ opened: false, reason: 'not-configured' });
      window.open(u, '_blank', 'noopener'); return Promise.resolve({ opened: true });
    }
    var w = null; try { w = window.open('', '_blank'); } catch (e) {} // abre ja no toque (popup blocker), preenche depois
    var email = userEmail();
    return fetch(API + '/api/pp/checkout?product=' + encodeURIComponent(productId) + (email ? '&email=' + encodeURIComponent(email) : ''))
      .then(function (r) { if (!r.ok) throw new Error('no-api-url'); return r.json(); })
      .then(function (j) { if (!j.url) throw new Error('no-api-url'); return j.url; })
      .catch(function () { return fallbackCheckout(productId); })
      .then(function (url) {
        if (!url) { if (w) w.close(); return { opened: false, reason: 'not-configured' }; }
        openUrl(url, w); return { opened: true };
      });
  }
  function restorePurchases() { return getEntitlements().then(function (e) { return { ok: true, ent: e }; }); }
  function grantLocal(productId) { var s = jget(KEY) || {}; s[productId] = true; jset(KEY, s); return Promise.resolve(); }
  function resetLocal() { localStorage.removeItem(KEY); localStorage.removeItem(SESS); localStorage.removeItem(CACHE); }

  window.PPAccess = {
    apiMode: apiMode, testMode: !apiMode && !!CFG.TEST_MODE, PACKS: PACKS,
    getEntitlements: getEntitlements, startCheckout: startCheckout, restorePurchases: restorePurchases,
    requestLoginLink: requestLoginLink, verifyCode: verifyCode, captureFromUrl: captureFromUrl, hasSession: function () { return !!session(); },
    userEmail: userEmail, signOut: signOut, grantLocal: grantLocal, resetLocal: resetLocal
  };
})();
