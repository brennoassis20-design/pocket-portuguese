/* Pocket Portuguese - app (JS puro, sem framework). */
(function () {
  'use strict';
  var CFG = window.PP_CONFIG, ACC = window.PPAccess;
  var $app = document.getElementById('app'), $toast = document.getElementById('toast');
  var D = { topics: [], byId: {}, audio: {} };
  var ENT = { 'rio-slang': false, 'love-family': false, carnaval: false, complete: false };
  var audio = new Audio(); audio.preload = 'none';
  var playingKey = null, prevHash = '#/', wake = null;

  /* ---------- util ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function toast(msg) { $toast.textContent = msg; $toast.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { $toast.classList.remove('on'); }, 2600); }
  function usd(n) { return 'US$ ' + n.toFixed(2); }

  /* ---------- estado ---------- */
  function load() { try { return JSON.parse(localStorage.getItem('pp_state')) || {}; } catch (e) { return {}; } }
  var S = load(); S.saved = S.saved || []; S.rate = S.rate || 1;
  function save() { localStorage.setItem('pp_state', JSON.stringify(S)); }

  /* ---------- icones ---------- */
  var ICON = {
    basics: 'M4 5h16v10H9l-5 4z', airport: 'M3 13l18-6-6 14-3-6-9-2z', taxi: 'M5 16h14v-5l-2-4H7l-2 4zM5 11h14M8 16v2M16 16v2',
    hotel: 'M3 19V6M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-7v5', restaurant: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 4-3 7h3v11',
    bar: 'M6 4h12l-6 8zM12 12v7M8 20h8', beach: 'M12 4a8 8 0 0 1 8 8H4a8 8 0 0 1 8-8zM12 12v8M8 20h8',
    sightseeing: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6', market: 'M5 8h14l-1 12H6zM9 8a3 3 0 0 1 6 0',
    money: 'M5 7h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5',
    help: 'M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4zM12 8v8M8 12h8'
  };
  var INK = { bar: 'p', beach: 'p', sightseeing: 'p', help: 'p' };
  function svg(d, o) {
    o = o || {};
    return '<svg width="' + (o.s || 22) + '" height="' + (o.s || 22) + '" viewBox="0 0 24 24" fill="' + (o.fill || 'none') + '" stroke="' + (o.stroke || '#10231F') + '" stroke-width="' + (o.w || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  var P = {
    play: 'M8 5l11 7-11 7z', back: 'M15 5l-7 7 7 7', expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', mark: 'M6 4h12v16l-6-4-6 4z',
    lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z', dl: 'M12 4v11M7 10l5 5 5-5M5 20h14', close: 'M6 6l12 12M18 6L6 18', search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4',
    star: 'M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z', tick: 'M5 12l5 5 9-10', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    me: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21a8 8 0 0 1 16 0', slow: 'M3 15c3-7 12-8 17-2l1 2zM6 18h2M14 18h2'
  };
  function logo(bg, fg, s) {
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 80 80" aria-hidden="true"><path d="M8 6 H72 V50 Q72 57 65 60.5 L40 74 L15 60.5 Q8 57 8 50 Z" fill="' + bg + '"/><text x="40" y="47" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="30" fill="' + fg + '">oi</text></svg>';
  }

  /* ---------- dados ---------- */
  var PACKMETA = {
    'rio-slang': { cls: 'p-rio', h: 'Rio Slang<br>“Gírias”', hero: ['#F0532B', '#10231F', '#10231F', '#F6EFE3', 'pit', '#10231F'], role: 'Extra pack', perks: ['“Valeu”, “beleza”, “mermão” and more', 'What it means + when to use it', 'Native audio, Rio accent'] },
    'love-family': { cls: 'p-love', h: 'Love &amp;<br>Family', hero: ['#10231F', '#F6EFE3', '#FFC23D', '#10231F', 'dark', '#FFC23D'], role: 'Extra pack', perks: ['Meeting the parents', 'Sunday lunch and compliments', 'Sweet words for your partner'] },
    carnaval: { cls: 'p-car', h: 'Carnaval &amp;<br>Nightlife', hero: ['#FFFFFF', '#10231F', '#F0532B', '#10231F', '', '#C2401C'], role: 'Extra pack', perks: ['Bloco and party talk', 'Costumes, samba, abadá', 'Safety phrases for the night'] },
    complete: { hero: ['#FFC23D', '#10231F', '#0B5D4E', '#F6EFE3', 'sun', '#0B5D4E'], role: 'Best value', perks: ['Every pack included', 'Rio Slang + Love & Family + Carnaval', 'Every future pack, free', 'One price, yours forever'] }
  };
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function loadData() {
    return Promise.all([getJSON('data/places.json'), getJSON('data/packs.json'), getJSON('data/audio.json').catch(function () { return {}; })]).then(function (r) {
      r[0].topics.forEach(function (t) { t.pack = false; D.topics.push(t); D.byId[t.id] = t; });
      r[1].packs.forEach(function (p) { p.pack = true; D.byId[p.id] = p; });
      D.packs = r[1].packs; D.free = r[0].topics; D.audio = r[2];
      console.info('[PP] data loaded: ' + D.free.length + ' places, ' + D.packs.length + ' packs');
    });
  }
  function isOpen(t) { return !t.pack || ENT[t.id]; }
  function phrase(tid, list, i) { var t = D.byId[tid]; return t && t[list] && t[list][i]; }
  function hasAudio(tid, list, i) { var a = D.audio[tid]; return !!(a && a.indexOf(list + '-' + pad(i + 1) + '.mp3') > -1); }
  function audioSrc(tid, list, i) { return 'audio/' + tid + '/' + list + '-' + pad(i + 1) + '.mp3'; }
  function keyOf(tid, list, i) { return tid + ':' + list + ':' + i; }
  function parseKey(k) { var a = k.split(':'); return [a[0], a[1], +a[2]]; }
  function isSaved(k) { return S.saved.indexOf(k) > -1; }

  /* ---------- audio ---------- */
  function setPlaying(k) {
    playingKey = k;
    document.querySelectorAll('.card').forEach(function (c) { c.classList.toggle('playing', c.getAttribute('data-key') === k && !!k); });
  }
  function play(k, rate) {
    var a = parseKey(k);
    if (!hasAudio(a[0], a[1], a[2])) { toast('Audio not available for this phrase yet.'); return; }
    audio.pause(); audio.src = audioSrc(a[0], a[1], a[2]);
    audio.defaultPlaybackRate = rate; audio.playbackRate = rate;
    try { audio.preservesPitch = true; audio.webkitPreservesPitch = true; } catch (e) {}
    setPlaying(k);
    var p = audio.play(); if (p && p.catch) p.catch(function (err) { if (err && err.name === 'AbortError') return; setPlaying(null); toast('Could not play the audio.'); });
  }
  audio.addEventListener('ended', function () { setPlaying(null); });
  audio.addEventListener('error', function () { setPlaying(null); });

  /* ---------- componentes ---------- */
  function phraseCard(tid, list, i, o) {
    o = o || {};
    var p = phrase(tid, list, i), k = keyOf(tid, list, i), ok = hasAudio(tid, list, i);
    var btns = '<button class="play" data-act="play" data-key="' + k + '" aria-label="Play audio: ' + esc(p.en) + '"' + (ok ? '' : ' disabled') + '>' + svg(P.play, { s: 18, fill: '#10231F', stroke: 'none' }) + '</button>';
    if (!o.mini) {
      btns += '<a class="ib" href="#/card/' + tid + '/' + list + '/' + i + '" aria-label="Show to a Brazilian">' + svg(P.expand, { s: 16, w: 2.2 }) + '</a>';
    }
    return '<article class="card" data-key="' + k + '"><div class="ct">' +
      (o.where ? '<span class="where">' + esc(o.where) + '</span>' : '') +
      '<span class="en">' + esc(p.en) + '</span><span class="pt" lang="pt-BR">' + esc(p.pt) + '</span><span class="say">' + esc(p.say) + '</span>' +
      (p.note ? '<span class="note">' + esc(p.note) + '</span>' : '') +
      '<div class="acts"><button class="slow" data-act="slow" data-key="' + k + '" aria-label="Play slowly"' + (ok ? '' : ' disabled') + '>' + svg(P.slow, { s: 16, w: 2 }) + 'Slow</button>' +
      (o.mini ? '' : '<button class="ib' + (isSaved(k) ? ' on' : '') + '" data-act="save" data-key="' + k + '" aria-pressed="' + isSaved(k) + '" aria-label="Save phrase">' + svg(P.mark, { s: 16, w: 2.2 }) + '</button>') + '</div>' +
      '</div><div class="cb">' + btns + '</div></article>';
  }
  function nav(cur) {
    var items = [['#/', 'Places', P.grid, 'places'], ['#/show', 'Show it', P.expand, 'show'], ['#/saved', 'Saved', P.mark, 'saved'], ['#/me', 'Profile', P.me, 'me']];
    return '<nav class="nav" aria-label="Main">' + items.map(function (i) {
      return '<a href="' + i[0] + '"' + (cur === i[3] ? ' aria-current="page"' : '') + '>' + svg(i[2], { s: 24, stroke: 'currentColor' }) + i[1] + '</a>';
    }).join('') + '</nav>';
  }
  function destSelect(id, cls, val) {
    return '<select id="' + id + '" class="inp ' + (cls || '') + '">' + '<option value="">Where in Brazil? (optional)</option>' +
      CFG.DESTINATIONS.map(function (d) { return '<option' + (d === val ? ' selected' : '') + '>' + esc(d) + '</option>'; }).join('') + '</select>';
  }
  function daysLeft() {
    if (!S.date) return null;
    var p = S.date.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2]), n = new Date(); n = new Date(n.getFullYear(), n.getMonth(), n.getDate());
    return Math.round((t - n) / 86400000);
  }

  /* ---------- telas ---------- */
  function vWelcome() {
    return '<main class="screen welcome waves"><div class="brand">' + logo('#FFC23D', '#10231F', 36) + '<b>pocket portuguese</b></div>' +
      '<div class="bubbles" aria-hidden="true"><div class="bub b1">Oi! Tudo bem?</div><div class="bub b2">Tudo ótimo!</div><div class="bub b3">Uma água de coco, por favor.</div></div>' +
      '<form class="wbottom" id="wform"><h1>Brazil,<br>from your<br>pocket.</h1><p>The Portuguese you’ll actually say — sorted by place, with native audio. Works offline.</p>' +
      '<div class="fld"><label for="wdate">When do you land in Brazil?</label><input id="wdate" class="inp" type="date" min="' + new Date().toISOString().slice(0, 10) + '">' +
      '<label class="sr" for="wdest">Where in Brazil?</label>' + destSelect('wdest', '') +
      '<button class="cta" type="submit">Start my trip</button></div></form></main>';
  }
  function vHome() {
    var dl = daysLeft(), dest = S.dest || 'Brazil';
    var offline = navigator.serviceWorker && navigator.serviceWorker.controller ? 'Saved offline · ready to go' : 'Getting ready for offline…';
    var box = dl == null ? '<span style="font-size:26px" aria-hidden="true">🇧🇷</span>' : dl > 1 ? '<b>' + dl + '</b><span>days</span>' : dl === 1 ? '<b>1</b><span>day</span>' : dl === 0 ? '<b>Today!</b><span>land</span>' : '<b>Oi!</b><span>in Brazil</span>';
    var tiles = D.free.map(function (t) {
      return '<a class="tile" href="#/t/' + t.id + '">' + svg(ICON[t.id], { stroke: INK[t.id] ? '#C2401C' : '#0B5D4E', w: 1.9 }) + '<span class="n"><b>' + esc(t.en) + '</b><i>' + esc(t.pt) + '</i></span></a>';
    }).join('');
    var packs = D.packs.map(function (p) {
      var m = PACKMETA[p.id], open = ENT[p.id], dark = p.id === 'love-family';
      var ic = open ? P.tick : P.lock;
      return '<a class="pack ' + m.cls + (open ? ' open' : '') + '" href="' + (open ? '#/t/' + p.id : '#/offer/' + p.id) + '"><span class="h"><span>' + m.h + '</span>' + svg(ic, { s: 18, w: 2.2, stroke: dark ? '#FFC23D' : '#10231F' }) + '</span><span class="tag">' + (open ? 'Open' : 'Unlock · ' + usd(CFG.PRICES[p.id])) + '</span></a>';
    }).join('');
    var gc = ENT.complete ? '<span class="gc done">' + svg(P.tick, { s: 14, w: 3, stroke: '#0B5D4E' }) + 'Complete</span>' : '<a class="gc" href="#/offer/complete">' + svg(P.star, { s: 14, fill: '#FFC23D', stroke: 'none' }) + 'Go Complete</a>';
    return '<main class="screen has-nav"><div class="top"><div class="hello">' + logo('#0B5D4E', '#FFC23D', 30) + '<b>Olá' + (firstName() ? ', ' + esc(firstName()) : '') + '!</b></div>' + gc + '</div>' +
      '<a class="trip waves sm" href="#/me" aria-label="Edit your trip"><div><div class="eyebrow">Your trip</div><h2>' + esc(dest) + '</h2><small>' + offline + '</small></div><div class="days">' + box + '</div></a>' +
      vInstallBanner() + '<label class="search" for="q">' + svg(P.search, { s: 20, stroke: '#4A5A55' }) + '<input id="q" type="search" placeholder="How do I say…" aria-label="Search a phrase" autocomplete="off" autocorrect="off" spellcheck="false"></label>' +
      '<div id="home-body"><div class="sec"><h3>Where are you?</h3><span>' + D.free.length + ' places</span></div><div class="grid">' + tiles + '</div>' +
      '<div class="sec" style="margin-top:14px"><h3>Extra packs</h3></div><div class="packs">' + packs + '</div></div><div id="results" hidden></div>' + nav('places') + '</main>';
  }
  function searchResults(q) {
    var n = norm(q.trim()), out = [];
    if (!n) return null;
    D.topics.concat(D.packs).forEach(function (t) {
      if (!isOpen(t)) return;
      ['say', 'hear'].forEach(function (l) {
        (t[l] || []).forEach(function (p, i) { if (norm(p.en).indexOf(n) > -1 || norm(p.pt).indexOf(n) > -1) out.push([t, l, i]); });
      });
    });
    if (!out.length) return '<div class="empty"><b>Nothing found</b>Try another word, in English or Portuguese.</div>';
    return '<div class="sec"><h3>' + out.length + ' result' + (out.length > 1 ? 's' : '') + '</h3></div><div class="list">' +
      out.slice(0, 40).map(function (r) { return phraseCard(r[0].id, r[1], r[2], { where: r[0].en + (r[1] === 'hear' ? " · they'll say" : '') }); }).join('') + '</div>';
  }
  function vTopic(id, tab) {
    var t = D.byId[id];
    if (!t) return vNotFound();
    if (!isOpen(t)) { location.replace('#/offer/' + id); return ''; }
    tab = tab === 'hear' ? 'hear' : 'say';
    var info = '';
    if (t.info) {
      var parts = t.info.replace(/^[^:]*:\s*/, '').split(/\s*·\s*/), lead = t.info.indexOf(':') > -1 ? t.info.split(':')[0] : '';
      var nums = parts.map(function (s) { var m = /^(\d+)\s+(.*?)\.?$/.exec(s); return m ? '<a href="tel:' + m[1] + '" aria-label="Call ' + m[1] + ', ' + esc(m[2]) + '"><b>' + m[1] + '</b><span>' + esc(m[2]) + '</span></a>' : ''; }).join('');
      info = '<section class="info waves pit" aria-label="Emergency numbers"><div class="eyebrow">' + esc(lead || 'Emergency') + '</div><div class="nums">' + nums + '</div></section>';
    }
    var list = (t[tab] || []).map(function (p, i) { return phraseCard(id, tab, i); }).join('');
    return '<main class="screen"><div class="bar"><a class="back" href="#/" aria-label="Back to places">' + svg(P.back, { w: 2.2 }) + '</a><div class="off">' + svg(P.dl, { s: 14, w: 2.4, stroke: '#0B5D4E' }) + 'Offline</div></div>' +
      '<div class="ttl"><h1>' + esc(t.en) + '</h1><p>' + esc(t.pt) + ' · tap to hear, tap ⤢ to show</p></div>' + info +
      '<div class="tabs" role="tablist" aria-label="Phrase type"><button role="tab" aria-selected="' + (tab === 'say') + '" data-act="tab" data-tab="say">You say</button><button role="tab" aria-selected="' + (tab === 'hear') + '" data-act="tab" data-tab="hear">They’ll say</button></div>' +
      '<div class="list" role="tabpanel">' + list + '</div></main>';
  }
  function vOffer(id) {
    var isC = id === 'complete', pk = D.byId[id], m = PACKMETA[id];
    if (!m || (!isC && !pk)) return vNotFound();
    var name = isC ? 'Pocket Portuguese\nComplete' : pk.en, ptn = isC ? 'Tudo incluído' : pk.pt;
    var intro = isC ? 'The full app: go past survival and hold a real conversation in Brazil.' : pk.intro;
    var h = m.hero, owned = ENT[id];
    var perks = m.perks.slice(); if (!isC) perks.splice(1, 0, pk.say.length + pk.hear.length + ' phrases with native audio'); perks = perks.slice(0, 4);
    var samples = '';
    var src = isC ? D.packs : [pk];
    if (!isC) samples = [0, 1, 2].map(function (i) { return phraseCard(id, 'say', i, { mini: true }); }).join('');
    else samples = D.packs.map(function (p) { return phraseCard(p.id, 'say', 0, { mini: true, where: p.en }); }).join('');
    var buy;
    if (owned) buy = '<div class="buy"><div class="pr"><b>Unlocked</b><span>You have this</span></div><a class="cta" href="' + (isC ? '#/' : '#/t/' + id) + '">' + (isC ? 'Back to places' : 'Open ' + esc(pk.en)) + '</a></div>';
    else buy = '<div class="buy"><div class="pr"><b>' + usd(CFG.PRICES[id]) + '</b><span>one-time · yours to keep</span></div><button class="cta pit" data-act="checkout" data-id="' + id + '">Unlock</button>' +
      '<small>' + (isC ? 'Includes all current and future packs.' : 'Opens a secure checkout. Your phrases appear here as soon as it is done.') + '</small>' +
      (ACC.testMode ? '<button class="ghost" data-act="grant" data-id="' + id + '">Test: simulate purchase</button>' : '') + '</div>';
    return '<main class="screen"><div class="bar"><a class="back" href="#/" aria-label="Back to places">' + svg(P.back, { w: 2.2 }) + '</a><div class="off">' + svg(P.dl, { s: 14, w: 2.4, stroke: '#0B5D4E' }) + 'Works offline</div></div>' +
      '<section class="hero waves ' + h[4] + '" style="background:' + h[0] + ';color:' + h[1] + (id === 'carnaval' ? ';border:1.5px solid #ECE3D3' : '') + '"><span class="role" style="background:' + h[2] + ';color:' + h[3] + '">' + m.role + '</span><h1>' + esc(name) + '</h1><div class="ptn" lang="pt-BR">' + esc(ptn) + '</div><p>' + esc(intro) + '</p>' +
      '<div class="perks">' + perks.map(function (x) { return '<div>' + svg(P.tick, { s: 16, w: 3, stroke: h[5] }) + '<span>' + esc(x) + '</span></div>'; }).join('') + '</div></section>' +
      '<h2 class="sam">Try it — free preview</h2><div class="sams">' + samples + '</div>' + buy + '</main>';
  }
  function bigClass(s) { return s.length > 46 ? 's' : s.length > 22 ? 'm' : ''; }
  function vCard(tid, list, i) {
    var t = D.byId[tid], p = t && phrase(tid, list, +i);
    if (!p || (!isOpen(t) && +i > 2)) return vNotFound();
    var k = keyOf(tid, list, +i), ok = hasAudio(tid, list, +i);
    return '<main class="screen showscr waves y" data-key="' + k + '"><div class="bar"><button class="x" data-act="close" aria-label="Close">' + svg(P.close, { s: 20, w: 2.4, stroke: '#FFC23D' }) + '</button><span class="lab">Show to a Brazilian</span><span style="width:44px"></span></div>' +
      '<span class="chip">Olá! Pode me ajudar?</span><div class="big"><h1 lang="pt-BR" class="' + bigClass(p.pt) + '">' + esc(p.pt) + '</h1><hr><div><span class="e">' + esc(p.en) + '</span><span class="p">' + esc(p.say) + '</span></div></div>' +
      '<div class="sbtn"><button class="a" data-act="play" data-key="' + k + '"' + (ok ? '' : ' disabled') + '>' + svg(P.play, { s: 18, fill: '#F0532B', stroke: 'none' }) + 'Play out loud</button>' +
      '<button class="b' + (isSaved(k) ? ' on' : '') + '" data-act="save" data-key="' + k + '" aria-pressed="' + isSaved(k) + '">' + svg(P.mark, { s: 18, w: 2.2 }) + '<span>' + (isSaved(k) ? 'Saved' : 'Save') + '</span></button></div></main>';
  }
  function quickRow(k) {
    var a = parseKey(k), p = phrase(a[0], a[1], a[2]); if (!p) return '';
    return '<a class="row" href="#/card/' + a[0] + '/' + a[1] + '/' + a[2] + '"><div class="t"><b lang="pt-BR">' + esc(p.pt) + '</b><span>' + esc(p.en) + '</span></div>' + svg(P.expand, { s: 20, w: 2.2 }) + '</a>';
  }
  function savedKeys() { return S.saved.filter(function (k) { var a = parseKey(k), t = D.byId[a[0]]; return t && isOpen(t) && phrase(a[0], a[1], a[2]); }); }
  function vShow() {
    var sk = savedKeys(), keys = sk.slice(), seen = {};
    sk.forEach(function (k) { seen[k] = 1; });
    ['basics', 'help', 'restaurant', 'taxi'].forEach(function (id) { (D.byId[id].say || []).slice(0, 4).forEach(function (p, i) { var k = keyOf(id, 'say', i); if (!seen[k]) keys.push(k); }); });
    return '<main class="screen has-nav"><h1 class="h1">Show it</h1><p class="sub">Tap a phrase to show it full screen to a Brazilian.</p><div class="list">' + keys.slice(0, 24).map(quickRow).join('') + '</div>' + nav('show') + '</main>';
  }
  function vSaved() {
    var sk = savedKeys();
    var body = sk.length ? '<div class="list">' + sk.map(function (k) { var a = parseKey(k); return phraseCard(a[0], a[1], a[2], { where: D.byId[a[0]].en }); }).join('') + '</div>'
      : '<div class="empty"><b>Nothing saved yet</b>Tap the bookmark on any phrase to keep it here, ready to show.</div>';
    return '<main class="screen has-nav"><h1 class="h1">Saved</h1><p class="sub">' + sk.length + ' phrase' + (sk.length === 1 ? '' : 's') + ' · works offline</p>' + body + nav('saved') + '</main>';
  }
  function getPhoto() { try { return localStorage.getItem('pp_photo') || ''; } catch (e) { return ''; } }
  function firstName() { return String(S.name || '').trim().split(/\s+/)[0] || ''; }
  function avatar(sz) {
    var ph = getPhoto(), nm = firstName(), st = 'width:' + sz + 'px;height:' + sz + 'px;font-size:' + Math.round(sz * .46) + 'px';
    if (ph) return '<span class="avatar" style="' + st + '"><img src="' + esc(ph) + '" alt="Your photo"></span>';
    return '<span class="avatar" style="' + st + '" aria-hidden="true">' + (nm ? esc(nm.charAt(0).toUpperCase()) : 'oi') + '</span>';
  }
  function resizePhoto(file, cb) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      try {
        var side = Math.min(im.naturalWidth, im.naturalHeight), cv = document.createElement('canvas'); cv.width = cv.height = 256;
        cv.getContext('2d').drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
        cb(cv.toDataURL('image/jpeg', 0.8));
      } catch (e) { cb(''); }
      URL.revokeObjectURL(url);
    };
    im.onerror = function () { URL.revokeObjectURL(url); cb(''); };
    im.src = url;
  }
  function vMe() {
    var rows = '<div class="st"><span>Pocket Portuguese</span><b>Unlocked</b></div>' + [['rio-slang', 'Rio Slang'], ['love-family', 'Love & Family'], ['carnaval', 'Carnaval & Nightlife'], ['complete', 'Complete']].map(function (r) {
      return '<div class="st"><span>' + esc(r[1]) + '</span>' + (ENT[r[0]] ? '<b>Unlocked</b>' : '<button class="getbtn" data-act="checkout" data-id="' + r[0] + '">Get · ' + usd(CFG.PRICES[r[0]]) + '</button>') + '</div>'; }).join('');
    var mail = ACC.apiMode ? esc(ACC.userEmail() || '') : '';
    return '<main class="screen has-nav"><h1 class="h1">Profile</h1><p class="sub">You and your settings.</p><div class="form">' +
      '<div class="box pcard"><div class="prow">' + avatar(84) + '<div class="pbtns"><label class="btn pbtn" for="mphoto">' + (getPhoto() ? 'Change photo' : 'Add photo') + '</label>' + (getPhoto() ? '<button class="btn line pbtn" data-act="rmphoto">Remove photo</button>' : '') + '</div>' +
      '<input id="mphoto" class="sr" type="file" accept="image/*"></div>' +
      '<div class="fld"><label for="mname">Your name</label><input id="mname" class="inp light" type="text" maxlength="30" autocomplete="given-name" placeholder="Sarah" value="' + esc(S.name || '') + '"></div>' +
      (mail ? '<div class="fld"><label for="mmail">E-mail</label><input id="mmail" class="inp light" type="email" value="' + mail + '" readonly></div>' : '') +
      '<p class="tiny">Saved on this phone only.</p></div>' +
      '<div class="fld"><label for="mdest">Destination</label>' + destSelect('mdest', 'light', S.dest) + '</div>' +
      '<div class="fld"><label for="mdate">Landing date</label><input id="mdate" class="inp light" type="date" value="' + esc(S.date || '') + '"></div>' +
      '<div class="fld"><label id="rl">Audio speed</label><div class="seg" role="group" aria-labelledby="rl">' + [0.75, 1, 1.25].map(function (r) { return '<button data-act="rate" data-rate="' + r + '" aria-pressed="' + (S.rate === r) + '">' + r + '×</button>'; }).join('') + '</div></div>' +
      '<div class="box"><h2>My packs</h2>' + rows + '</div>' +
      (ACC.apiMode ? '<div class="box"><h2>Signing in</h2><p>No password needed — we email you a 6-digit code each time you sign in.</p><button class="btn" data-act="restore">Restore purchases</button><button class="btn line" data-act="signout">Sign out</button></div>'
        : '<div class="box"><h2>Restore purchases</h2><p>Bought a pack already? Enter the e-mail you used at checkout.</p><label class="sr" for="memail">E-mail</label><input id="memail" class="inp light" type="email" inputmode="email" autocomplete="email" placeholder="you@email.com" value="' + esc(S.email || '') + '"><button class="btn" data-act="restore">Restore purchases</button></div>') +
      '<div class="box"><h2>About</h2><p>Pocket Portuguese ' + esc(CFG.VERSION) + '. Brazil, from your pocket: the Portuguese you’ll actually say, sorted by place, with native audio. After the first open it works offline — add it to your Home Screen for the best experience.</p>' + (isInstalled() ? '' : '<a class="btn line" href="#/install">Install on your phone</a>') + '<a class="btn line" href="mailto:' + esc(CFG.SUPPORT_EMAIL) + '?subject=Pocket%20Portuguese">Help: ' + esc(CFG.SUPPORT_EMAIL) + '</a><button class="btn line" data-act="reset">Reset app data</button></div>' +
      '</div>' + nav('me') + '</main>';
  }
  function flash() { var m = sessionStorage.getItem('pp_flash'); sessionStorage.removeItem('pp_flash'); return m || ''; }
  function authShell(inner) {
    return '<main class="screen welcome waves"><div class="brand">' + logo('#FFC23D', '#10231F', 36) + '<b>pocket portuguese</b></div>' + inner + '</main>';
  }
  function vSignin() {
    var m = flash();
    return authShell('<form class="wbottom" id="sform" novalidate><h1>Sign<br>in.</h1><p>Use the e-mail you bought with. We’ll send you a one-tap link — no password.</p>' +
      (m ? '<p class="notice" role="alert">' + esc(m) + '</p>' : '') +
      '<div class="fld"><label for="semail">Your e-mail</label><input id="semail" class="inp" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="you@email.com" required value="' + esc(S.pendingEmail || '') + '">' +
      '<button class="cta" type="submit" id="sbtn">Email me the link</button></div>' + (isInstalled() ? '' : '<a class="small lnk" href="#/install">How to install the app</a>') + '</form>');
  }
  function vSent() {
    return authShell('<div class="wbottom"><h1>Check<br>your e-mail.</h1><p>If <b>' + esc(S.pendingEmail || 'that address') + '</b> has Pocket Portuguese, a sign-in link is on its way. Open it on this device to come right in.</p>' +
      '<form class="fld codebox" id="cform" novalidate><label for="scode">Type the 6-digit code from the e-mail</label>' +
      '<input id="scode" class="inp code" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" placeholder="••••••" aria-describedby="chint">' +
      '<p class="small" id="chint">On an iPhone with the app on your Home Screen, use the code — the link opens in Safari instead.</p><p class="notice" id="cerr" role="alert" hidden></p>' +
      '<button class="cta" type="submit" id="cbtn">Sign in</button></form>' +
      '<p class="small">Nothing there? Check spam, or wait a moment.</p><div class="fld"><button class="cta ghostw" id="resend" data-act="resend" disabled>Resend link</button>' +
      '<a class="cta ghostw" href="#/signin">Use a different e-mail</a></div></div>');
  }
  function vNoAccess() {
    var sales = CFG.SALES_URL && !/^\[/.test(CFG.SALES_URL) ? CFG.SALES_URL : '', who = ACC.userEmail();
    return authShell('<div class="wbottom"><h1 class="t2">No active purchase for this e-mail</h1><p>' + (who ? 'You’re signed in as <b>' + esc(who) + '</b>, but we can’t find Pocket Portuguese on it. ' : '') + 'Bought with another e-mail? Sign out and use that one.</p>' +
      '<div class="fld">' + (sales ? '<a class="cta" href="' + esc(sales) + '" target="_blank" rel="noopener">Get Pocket Portuguese</a>' : '<span class="cta" aria-disabled="true" style="opacity:.6">Get Pocket Portuguese</span>') +
      '<button class="cta ghostw" data-act="recheck">Check again</button><button class="cta ghostw" data-act="signout">Use another e-mail</button>' +
      '<a class="small lnk" href="mailto:' + esc(CFG.SUPPORT_EMAIL) + '?subject=Pocket%20Portuguese%20access">Need help? Contact support</a></div></div>');
  }
  function vNotFound() { return '<main class="screen"><div class="empty"><b>Page not found</b><a href="#/">Back to places</a></div></main>'; }

  /* ---------- instalar o app (guia) ---------- */
  var APP_URL = CFG.APP_URL || 'https://pocket.kitmundi.com/app/';
  var deferredPrompt = null;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function isInstalled() {
    try { if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true; } catch (e) {}
    return navigator.standalone === true;
  }
  // kind: ios-safari | ios-other | android | desktop | inapp-ios | inapp-android
  function platform() {
    var ua = navigator.userAgent || '';
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    var inapp = /FBAN|FBAV|FB_IAB|FBIOS|Instagram|\bGSA\/|GoogleApp|Gmail|TikTok|musical_ly|BytedanceWebview|\bLine\/|Snapchat|Twitter|MicroMessenger|WhatsApp|Pinterest|LinkedInApp|; wv\)/i.test(ua) ||
      (ios && /AppleWebKit/.test(ua) && !/Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua));
    if (ios) return inapp ? 'inapp-ios' : /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua) ? 'ios-other' : 'ios-safari';
    if (android) return inapp ? 'inapp-android' : 'android';
    return 'desktop';
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; if (/^#\/install/.test(location.hash)) route(); });
  window.addEventListener('appinstalled', function () { deferredPrompt = null; lsSet('pp_installed', '1'); if (/^#\/install/.test(location.hash)) route(); });
  function copyLink() {
    function fallback() {
      try { var t = document.createElement('textarea'); t.value = APP_URL; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, 999); var ok = document.execCommand('copy'); document.body.removeChild(t); toast(ok ? 'Link copied' : 'Copy this: ' + APP_URL); } catch (e) { toast('Copy this: ' + APP_URL); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(APP_URL).then(function () { toast('Link copied'); }).catch(fallback); else fallback();
  }
  var IC = {
    share: 'M12 3v12M8 7l4-4 4 4M7 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1',
    add: 'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM12 8v8M8 12h8',
    dots: 'M12 5.2v.1M12 12v.1M12 18.7v.1', dots3: 'M5 12h.1M12 12h.1M19 12h.1',
    fwd: 'M9 5l7 7-7 7', phone: 'M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 18h2', book: 'M5 5a2 2 0 0 1 2-2h12v16H7a2 2 0 0 0-2 2zM5 19V5', tabs: 'M8 8h11v11H8zM5 15V5h10',
    out: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', home: 'M4 11l8-7 8 7M6 10v10h12V10'
  };
  function ic(k, o) { o = o || {}; o.w = o.w || 2.2; return svg(IC[k] || P[k], o); }
  function step(n, title, body, ill) {
    return '<li class="istep"><span class="inum">' + n + '</span><div class="itxt"><b>' + title + '</b>' + (body ? '<p>' + body + '</p>' : '') + (ill ? '<div class="ill" aria-hidden="true">' + ill + '</div>' : '') + '</div></li>';
  }
  var ILL = {
    safariBar: '<div class="ibar"><i>' + ic('fwd', { s: 20, stroke: '#9AA8A3' }).replace('<svg', '<svg style="transform:scaleX(-1)"') + '</i><i>' + ic('fwd', { s: 20, stroke: '#9AA8A3' }) + '</i><i class="hot">' + ic('share', { s: 24, stroke: '#0B5D4E' }) + '</i><i>' + ic('book', { s: 20, stroke: '#9AA8A3' }) + '</i><i>' + ic('tabs', { s: 20, stroke: '#9AA8A3' }) + '</i></div><div class="itag">Bottom of Safari</div>',
    iosRow: '<div class="irow">' + '<span>Add to Favorites</span></div><div class="irow hot"><span>Add to Home Screen</span>' + ic('add', { s: 22, stroke: '#10231F' }) + '</div><div class="irow"><span>Find on Page</span></div>',
    iosAdd: '<div class="isheet"><span class="mut">Cancel</span><b>Add to Home Screen</b><span class="hot">Add</span></div>',
    chromeBar: '<div class="ibar top"><i class="url">pocket.kitmundi.com</i><i class="hot">' + ic('dots', { s: 24, stroke: '#0B5D4E' }) + '</i></div><div class="itag">Top right of Chrome</div>',
    andRow: '<div class="irow"><span>New tab</span></div><div class="irow hot"><span>Install app</span>' + ic('phone', { s: 22, stroke: '#10231F' }) + '</div><div class="irow"><span>Share…</span></div>',
    iosDots: '<div class="ibar top"><i class="url">instagram.com</i><i class="hot">' + ic('dots3', { s: 26, stroke: '#0B5D4E', w: 3 }) + '</i></div><div class="itag">••• or ⋯ in the corner</div>',
    iosOpen: '<div class="irow hot"><span>Open in Safari</span>' + ic('out', { s: 22, stroke: '#10231F' }) + '</div>',
    andOpen: '<div class="irow hot"><span>Open in Chrome / browser</span>' + ic('out', { s: 22, stroke: '#10231F' }) + '</div>'
  };
  function warnBox(txt) {
    return '<div class="iwarn"><b>' + txt + '</b><button class="cta pit" data-act="copylink">' + ic('out', { s: 20, stroke: '#FFF' }) + ' Copy link</button><small>Then paste it in ' + (platform().indexOf('ios') > -1 ? 'Safari' : 'Chrome') + '.</small></div>';
  }
  function iosSteps(extraLast) {
    return '<ol class="isteps">' +
      step(1, 'Tap the Share button', 'It’s the square with an arrow, at the bottom of the screen.', ILL.safariBar) +
      step(2, 'Tap “Add to Home Screen”', 'Scroll down the list if you don’t see it.', ILL.iosRow) +
      step(3, 'Tap “Add”', 'Top right corner. The app icon appears on your Home Screen.', ILL.iosAdd) +
      step(4, 'Open it from your Home Screen', 'Sign in again with your e-mail and the <b>6-digit code</b>. The Home Screen app doesn’t share your Safari sign-in — this is normal, and you only do it once.', '<div class="ihome">' + ic('home', { s: 26, stroke: '#FFC23D' }) + '<span>Pocket PT</span></div>') + '</ol>';
  }
  function androidSteps() {
    var btn = deferredPrompt ? '<button class="cta" data-act="doinstall">' + ic('dl', { s: 20 }) + ' Install app</button><p class="ialt">Or do it by hand:</p>' : '';
    return btn + '<ol class="isteps">' +
      step(1, 'Tap the menu ⋮', 'Top right corner of Chrome.', ILL.chromeBar) +
      step(2, 'Tap “Install app”', 'Or “Add to Home screen” on some phones.', ILL.andRow) +
      step(3, 'Open it from your Home Screen', 'If it asks you to sign in, use your e-mail and the <b>6-digit code</b>.', '<div class="ihome">' + ic('home', { s: 26, stroke: '#FFC23D' }) + '<span>Pocket PT</span></div>') + '</ol>';
  }
  function vInstall() {
    var k = platform(), body = '', head = 'Add it to your phone. Works offline, opens in one tap.';
    if (isInstalled()) { head = 'You’re all set.'; body = '<div class="idone">' + ic('tick', { s: 28, stroke: '#0B5D4E', w: 3 }) + '<p>Pocket Portuguese is installed on this phone.</p></div>'; }
    else if (k === 'desktop') {
      body = '<div class="ibig"><div class="itag">Open this on your phone</div><b>pocket.kitmundi.com/app</b></div><p class="ip">Pocket Portuguese is made for your phone. Open the address above in your phone’s browser, then follow the steps to add it to your Home Screen.</p><button class="cta" data-act="copylink">' + ic('out', { s: 20 }) + ' Copy link</button>';
    } else if (k === 'inapp-ios' || k === 'inapp-android') {
      var ios = k === 'inapp-ios';
      body = warnBox('This browser can’t install the app. Open it in ' + (ios ? 'Safari' : 'Chrome') + ' first.') +
        '<ol class="isteps">' + step(1, 'Tap ••• or ⋯', 'In a corner of this screen.', ILL.iosDots) + step(2, 'Choose “Open in browser”', ios ? 'It opens in Safari.' : 'It opens in Chrome.', ios ? ILL.iosOpen : ILL.andOpen) + step(3, 'Come back to this page', 'You’ll see the steps to add the app.', '') + '</ol>';
    } else if (k === 'ios-other') {
      body = '<div class="iwarn soft"><b>Safari is the safest way to install on iPhone.</b><button class="cta pit" data-act="copylink">' + ic('out', { s: 20, stroke: '#FFF' }) + ' Copy link</button><small>Paste it in Safari, or follow the steps here.</small></div>' + iosSteps();
    } else if (k === 'ios-safari') body = iosSteps();
    else body = androidSteps();
    var back = ACC.apiMode && !ACC.hasSession() ? 'Back' : lsGet('pp_install_seen') && !/from=login/.test(location.hash) ? 'Back' : 'Maybe later';
    return '<main class="screen install"><div class="brand">' + logo('#0B5D4E', '#FFC23D', 34) + '<b>pocket portuguese</b></div><h1 class="h1">Install the app</h1><p class="sub">' + head + '</p>' + body +
      '<button class="cta ghost" data-act="installback">' + (isInstalled() ? 'Back' : back) + '</button></main>';
  }
  function vInstallBanner() {
    if (isInstalled() || platform() === 'desktop') return '';
    var t = +lsGet('pp_inst_dismiss') || 0;
    if (t && Date.now() - t < 4 * 86400000) return '';
    return '<div class="ibanner" role="region" aria-label="Install the app"><a href="#/install">' + svg(IC.phone, { s: 26, stroke: '#FFC23D', w: 2 }) + '<span><b>Install the app</b><i>Works offline</i></span></a><button data-act="dismissinst" aria-label="Dismiss">' + svg('M6 6l12 12M18 6L6 18', { s: 16, stroke: '#DCEBE5', w: 2.5 }) + '</button></div>';
  }
  function maybeAutoGuide() {
    if (!ACC.apiMode || !ACC.hasSession() || isInstalled() || lsGet('pp_install_seen') || lsGet('pp_installed')) return false;
    lsSet('pp_install_seen', '1'); return true;
  }

  /* ---------- roteador ---------- */
  function wakeOn() { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {}); }
  function wakeOff() { if (wake) { wake.release().catch(function () {}); wake = null; } }
  var curHash = '', tick = null;
  function startResendTimer() {
    var btn = document.getElementById('resend'); if (!btn) return;
    function upd() { var left = 60 - Math.floor((Date.now() - (S.sentAt || 0)) / 1000); if (left > 0) { btn.disabled = true; btn.textContent = 'Resend link in ' + left + 's'; } else { btn.disabled = false; btn.textContent = 'Resend link'; clearInterval(tick); } }
    upd(); tick = setInterval(upd, 1000);
  }
  function route() {
    var h = location.hash || '#/', parts = h.split('?')[0].slice(2).split('/'), r = parts[0], html;
    if (curHash && curHash.indexOf('#/card') !== 0 || !curHash) { if (curHash) prevHash = curHash; }
    curHash = h;
    audio.pause(); setPlaying(null);
    if (r !== 'card') wakeOff();
    clearInterval(tick);
    var authR = r === 'signin' || r === 'sent' || r === 'noaccess';
    if (!ACC.apiMode && authR) { location.replace('#/'); return; }
    if (ACC.apiMode) {
      if (!ACC.hasSession()) { if (r !== 'signin' && r !== 'sent' && r !== 'install') { location.replace('#/signin'); return; } }
      else if (r === 'signin' || r === 'sent') { location.replace('#/'); return; }
      else if (!(ENT.core || ENT.complete)) { if (r !== 'noaccess' && r !== 'install') { location.replace('#/noaccess'); return; } }
      else if (r === 'noaccess') { location.replace('#/'); return; }
    }
    if (r === '' && S.onboarded && maybeAutoGuide()) { location.replace('#/install?from=login'); return; }
    if (!authR && !S.onboarded && r !== 'welcome' && r !== 'install') { location.replace('#/welcome'); return; }
    if (S.onboarded && r === 'welcome') { location.replace('#/'); return; }
    switch (r) {
      case 'welcome': html = vWelcome(); break;
      case 'signin': html = vSignin(); break;
      case 'sent': html = vSent(); break;
      case 'noaccess': html = vNoAccess(); break;
      case '': html = vHome(); break;
      case 't': html = vTopic(parts[1], parts[2]); break;
      case 'offer': html = vOffer(parts[1]); break;
      case 'card': html = vCard(parts[1], parts[2], parts[3]); wakeOn(); break;
      case 'show': html = vShow(); break;
      case 'saved': html = vSaved(); break;
      case 'me': html = vMe(); break;
      case 'install': html = vInstall(); break;
      default: html = vNotFound();
    }
    if (html === '') return;
    $app.innerHTML = html; window.scrollTo(0, 0);
    document.title = 'Pocket Portuguese';
    if (r === 'sent') startResendTimer();
  }

  /* ---------- eventos ---------- */
  var pressT = null, longFired = false;
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-act=play],[data-act=slow]')) e.preventDefault(); });
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('[data-act=play]'); if (!b || b.disabled) return;
    longFired = false; clearTimeout(pressT);
    pressT = setTimeout(function () { longFired = true; play(b.getAttribute('data-key'), 0.75); }, 550);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(pressT); }); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act'), k = b.getAttribute('data-key');
    if (act === 'play') { if (longFired) { longFired = false; return; } if (playingKey === k && !audio.paused) { audio.pause(); setPlaying(null); } else play(k, S.rate); }
    else if (act === 'slow') play(k, 0.75);
    else if (act === 'save') {
      var i = S.saved.indexOf(k); if (i > -1) S.saved.splice(i, 1); else S.saved.push(k); save();
      var on = isSaved(k);
      document.querySelectorAll('[data-act=save][data-key="' + k + '"]').forEach(function (x) { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); var s = x.querySelector('span'); if (s) s.textContent = on ? 'Saved' : 'Save'; });
      toast(on ? 'Saved' : 'Removed from Saved');
      if (location.hash === '#/saved' && !on) route();
    }
    else if (act === 'tab') { var p = location.hash.split('/'); location.hash = '#/t/' + p[2] + '/' + b.getAttribute('data-tab'); }
    else if (act === 'close') { location.hash = prevHash && prevHash.indexOf('#/card') !== 0 ? prevHash : '#/show'; }
    else if (act === 'rate') { S.rate = +b.getAttribute('data-rate'); save(); document.querySelectorAll('[data-act=rate]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }
    else if (act === 'checkout') {
      ACC.startCheckout(b.getAttribute('data-id')).then(function (r) { if (!r.opened) toast(ACC.apiMode ? 'Checkout is not available right now.' : 'Checkout link not set yet (test mode).'); });
    }
    else if (act === 'grant') { ACC.grantLocal(b.getAttribute('data-id')).then(refreshEnt).then(function () { toast('Unlocked (test mode)'); route(); }); }
    else if (act === 'restore') {
      if (ACC.apiMode) { recheck(true); return; }
      var em = document.getElementById('memail').value.trim();
      if (!/^\S+@\S+\.\S+$/.test(em)) { toast('Enter a valid e-mail.'); return; }
      S.email = em; save();
      ACC.restorePurchases(em).then(function (r) { toast(r.ok ? 'Purchases restored.' : 'E-mail saved. Restore will work once checkout is connected.'); refreshEnt().then(route); });
    }
    else if (act === 'rmphoto') { try { localStorage.removeItem('pp_photo'); } catch (er) {} route(); }
    else if (act === 'recheck') { recheck(true); }
    else if (act === 'copylink') { copyLink(); }
    else if (act === 'dismissinst') { lsSet('pp_inst_dismiss', String(Date.now())); var bn = document.querySelector('.ibanner'); if (bn) bn.remove(); }
    else if (act === 'installback') { if (ACC.hasSession()) lsSet('pp_install_seen', '1'); location.hash = '#/'; }
    else if (act === 'doinstall') { if (deferredPrompt) { var dp = deferredPrompt; deferredPrompt = null; dp.prompt(); dp.userChoice.then(function (c) { if (c && c.outcome === 'accepted') lsSet('pp_installed', '1'); route(); }).catch(function () { route(); }); } }
    else if (act === 'signout') { ACC.signOut(); ENT = emptyEnt(); S.pendingEmail = ''; save(); location.hash = '#/signin'; }
    else if (act === 'resend') {
      b.disabled = true; b.textContent = 'Sending…';
      ACC.requestLoginLink(S.pendingEmail).then(function () { S.sentAt = Date.now(); save(); toast('Link sent again.'); startResendTimer(); })
        .catch(function (err) { toast(err.message === 'Failed to fetch' ? 'Can’t reach the server. Check your connection.' : err.message); S.sentAt = 0; startResendTimer(); });
    }
    else if (act === 'reset') {
      if (confirm('Erase your trip, saved phrases and settings on this device?')) { localStorage.removeItem('pp_state'); try { localStorage.removeItem('pp_photo'); } catch (er) {} ACC.resetLocal(); S = { saved: [], rate: 1 }; location.hash = '#/'; location.reload(); }
    }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'sform') { e.preventDefault(); signinSubmit(); return; }
    if (e.target.id === 'cform') { e.preventDefault(); codeSubmit(); return; }
    if (e.target.id !== 'wform') return; e.preventDefault();
    S.date = document.getElementById('wdate').value || null; S.dest = document.getElementById('wdest').value || null; S.onboarded = true; save(); location.hash = '#/';
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'scode') { var d = e.target.value.replace(/\D/g, '').slice(0, 6); if (d !== e.target.value) e.target.value = d; return; }
    if (e.target.id === 'mname') { S.name = e.target.value.slice(0, 30); save(); var av = document.querySelector('.pcard .avatar'); if (av && !getPhoto()) av.textContent = firstName() ? firstName().charAt(0).toUpperCase() : 'oi'; return; }
    if (e.target.id !== 'q') return;
    var res = document.getElementById('results'), body = document.getElementById('home-body'), html = searchResults(e.target.value);
    if (html == null) { res.hidden = true; body.hidden = false; res.innerHTML = ''; } else { res.innerHTML = html; res.hidden = false; body.hidden = true; }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'mphoto' && e.target.files && e.target.files[0]) {
      resizePhoto(e.target.files[0], function (d) { if (!d) { toast('Could not use that photo.'); return; } try { localStorage.setItem('pp_photo', d); toast('Photo saved on this phone'); } catch (er) { toast('Could not save the photo.'); } route(); });
      return;
    }
    if (e.target.id === 'mdest') { S.dest = e.target.value || null; save(); toast('Saved'); }
    if (e.target.id === 'mdate') { S.date = e.target.value || null; save(); toast('Saved'); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (location.hash.indexOf('#/card') === 0) wakeOn();
    if (ACC.apiMode && ACC.hasSession() && navigator.onLine !== false) recheck(false); // volta do checkout: reconsulta
  });
  window.addEventListener('online', function () { if (ACC.apiMode && ACC.hasSession()) recheck(false); });
  function codeSubmit() {
    var inp = document.getElementById('scode'), btn = document.getElementById('cbtn'), err = document.getElementById('cerr'), code = inp.value.replace(/\D/g, '');
    err.hidden = true;
    if (code.length !== 6) { err.textContent = 'Enter the 6 digits from the e-mail.'; err.hidden = false; inp.focus(); return; }
    btn.disabled = true; btn.textContent = 'Signing in…';
    ACC.verifyCode(S.pendingEmail, code).then(function () { return refreshEnt(); }).then(function () { location.hash = '#/'; route(); })
      .catch(function (e) {
        btn.disabled = false; btn.textContent = 'Sign in';
        err.textContent = !e ? '' : e.code === 'bad-code' ? 'That code didn’t work. Check the e-mail and try again, or request a new one.'
          : e.code === 'rate-limit' ? 'Too many attempts. Try again in 15 minutes, or use the link in the e-mail.'
          : e.code === 'server' ? 'Something went wrong on our side. Try again in a moment.' : 'Can’t reach the server. Check your connection.';
        err.hidden = false; inp.select();
      });
  }
  function signinSubmit() {
    var inp = document.getElementById('semail'), btn = document.getElementById('sbtn'), em = inp.value.trim().toLowerCase();
    if (!/^\S+@\S+\.\S{2,}$/.test(em)) { toast('Enter a valid e-mail.'); inp.focus(); return; }
    btn.disabled = true; btn.textContent = 'Sending…';
    ACC.requestLoginLink(em).then(function () { S.pendingEmail = em; S.sentAt = Date.now(); save(); location.hash = '#/sent'; })
      .catch(function (err) { btn.disabled = false; btn.textContent = 'Email me the link'; toast(/fetch|network/i.test(err.message) ? 'Can’t reach the server. Check your connection.' : err.message); });
  }
  function entKey(e) { return ['core', 'rio-slang', 'love-family', 'carnaval', 'complete'].map(function (k) { return e[k] ? 1 : 0; }).join(''); }
  function recheck(manual) {
    var before = entKey(ENT);
    return refreshEnt().then(function () {
      var changed = before !== entKey(ENT);
      if (manual) toast(ENT._source === 'cache' ? 'You’re offline — showing your saved purchases.' : 'Purchases up to date.');
      else if (changed && ACC.PACKS.some(function (id) { return ENT[id]; })) toast('Your purchase is unlocked!');
      if ((changed || !ACC.hasSession()) && location.hash.indexOf('#/card') !== 0) route();
    });
  }
  window.addEventListener('hashchange', route);

  /* ---------- inicio ---------- */
  function emptyEnt() { return { core: false, 'rio-slang': false, 'love-family': false, carnaval: false, complete: false }; }
  function refreshEnt() {
    var had = ACC.hasSession();
    return ACC.getEntitlements().then(function (e) {
      ENT = e;
      var open = ACC.PACKS.filter(function (id) { return e[id]; });
      if (open.length && navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'cache-audio', ids: open });
    }).catch(function (err) {
      if (err && err.code === 'auth') { ENT = emptyEnt(); if (had) sessionStorage.setItem('pp_flash', 'Your session expired. Enter your e-mail to sign in again.'); }
      else console.warn('[PP] entitlements unavailable', err && err.message);
    });
  }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js', { scope: './' }).then(function (r) { console.info('[PP] service worker registered, scope ' + (r && r.scope)); })
      .catch(function (err) { console.warn('[PP] service worker failed', err); });
    navigator.serviceWorker.addEventListener('controllerchange', function () { if (location.hash === '' || location.hash === '#/') route(); });
  }
  var cap = ACC.captureFromUrl();
  if (cap.status === 'error') sessionStorage.setItem('pp_flash', cap.message);
  Promise.all([loadData(), refreshEnt()]).then(function () { registerSW(); route(); document.documentElement.setAttribute('data-ready', '1'); })
    .catch(function (err) { console.error('[PP] boot failed', err); $app.innerHTML = '<main class="screen"><div class="empty"><b>Could not load</b>Check your connection and reload.</div></main>'; });
})();
