/* أنت تحت المجهر — المحرك: اسم ← ١٠ أسئلة ← تحليل */
(function () {
  'use strict';
  var POOL = window.POOL || [], AXES = window.AXES || [];
  var AX = {}; AXES.forEach(function (a) { AX[a.id] = a; });
  var app = document.getElementById('app');
  var K = { prog: 'utm2_prog', res: 'utm2_results', theme: 'utm_theme_v1', name: 'utm2_name' };
  var N = 10;
  var SITE = 'أنت تحت المجهر';

  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function otxt(o) { return typeof o === 'string' ? o : (o && o.t != null ? String(o.t) : ''); }
  /* ---------- light confetti on result (skipped for reduced-motion) ---------- */
  function confetti() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var host = document.createElement('div');
      host.className = 'confetti-layer';
      var colors = ['#c9a86a', '#e3c890', '#e6dcc8', '#9a7736'];
      var n = (window.innerWidth < 480) ? 24 : 38;
      for (var i = 0; i < n; i++) {
        var p = document.createElement('i');
        p.style.left = (Math.random() * 100).toFixed(2) + '%';
        p.style.background = colors[i % colors.length];
        p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
        p.style.animationDuration = (1.1 + Math.random() * 0.7).toFixed(2) + 's';
        p.style.width = (4 + Math.random() * 4).toFixed(1) + 'px';
        p.style.height = (7 + Math.random() * 6).toFixed(1) + 'px';
        p.style.opacity = (0.45 + Math.random() * 0.45).toFixed(2);
        host.appendChild(p);
      }
      document.body.appendChild(host);
      setTimeout(function () { if (host.parentNode) host.parentNode.removeChild(host); }, 2200);
    } catch (e) {}
  }

  /* ---------- soft generated sounds (Web Audio, no files) ---------- */
  var AC = null;
  function actx() {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!AC) AC = new C();
      if (AC.state === 'suspended' && AC.resume) AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function note(c, f, t0, dur, peak) {
    var o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sine'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = 2200;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(lp); lp.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function sfx(kind) {
    var c = actx(); if (!c) return;
    try {
      var t = c.currentTime + 0.01;
      if (kind === 'tap') { note(c, 523.25, t, 0.15, 0.045); note(c, 783.99, t + 0.06, 0.18, 0.03); }
      else if (kind === 'reveal') { note(c, 392, t, 0.45, 0.05); note(c, 523.25, t + 0.12, 0.45, 0.045); note(c, 659.25, t + 0.24, 0.6, 0.04); }
      else if (kind === 'share') { note(c, 659.25, t, 0.2, 0.045); note(c, 987.77, t + 0.1, 0.26, 0.035); }
    } catch (e) {}
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mean(a) { if (!a.length) return 0; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function siteUrl() { return location.origin + location.pathname; }

  function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); var b = document.getElementById('themeBtn'); if (b) b.querySelector('.theme-label').textContent = t === 'night' ? 'ليلي' : 'نهاري'; }
  function toggleTheme() { var t = document.documentElement.getAttribute('data-theme') === 'night' ? 'day' : 'night'; write(K.theme, t); applyTheme(t); }
  applyTheme(read(K.theme, 'night'));

  var run = null;
  function newSession() {
    var byAx = {}; POOL.forEach(function (q) { (byAx[q.ax] = byAx[q.ax] || []).push(q); });
    var axes = shuffle(Object.keys(byAx).filter(function (a) { return byAx[a].length >= 3; })).slice(0, 5);
    var chosen = [], used = {};
    axes.forEach(function (a) {
      var bs = byAx[a].filter(function (q) { return q.t === 'b'; });
      var as = byAx[a].filter(function (q) { return q.t === 'a'; });
      if (bs.length) { var q1 = bs[Math.floor(Math.random() * bs.length)]; chosen.push(q1); used[q1.id] = 1; }
      var rest = as.filter(function (q) { return !used[q.id]; });
      if (rest.length) { var q2 = rest[Math.floor(Math.random() * rest.length)]; chosen.push(q2); used[q2.id] = 1; }
    });
    var pool = shuffle(POOL.filter(function (q) { return !used[q.id]; }));
    while (chosen.length < N && pool.length) {
      var cand = pool.pop();
      var bcount = chosen.filter(function (q) { return q.t === 'b'; }).length;
      if (cand.t === 'b' && bcount >= 4) continue;
      chosen.push(cand); used[cand.id] = 1;
    }
    return { qs: shuffle(chosen), i: 0, ans: [] };
  }
  function saveProg() { write(K.prog, { ids: run.qs.map(function (q) { return q.id; }), i: run.i, ans: run.ans }); }

  function analyse(qs, ans) {
    var byAx = {};
    qs.forEach(function (q, i) {
      var v = ans[i]; if (v == null) return;
      var o = byAx[q.ax] = byAx[q.ax] || { b: [], a: [], items: [] };
      if (q.t === 'b') o.b.push(v); else o.a.push(v);
      o.items.push({ q: q, v: v });
    });
    var rows = Object.keys(byAx).map(function (ax) {
      var o = byAx[ax];
      var belief = o.b.length ? mean(o.b) : null;
      var act = o.a.length ? mean(o.a) : null;
      var consist = act == null ? null : (3 - act);
      return { ax: ax, belief: belief, act: act, consist: consist, gap: (belief != null && consist != null) ? (belief - consist) : null, items: o.items };
    });
    rows.sort(function (x, y) { return Math.abs(y.gap || 0) - Math.abs(x.gap || 0); });
    return rows;
  }
  function band(row) {
    var a = AX[row.ax];
    if (row.gap != null && row.gap >= 0.75) return a.over;
    if (row.gap != null && row.gap <= -0.75) return a.under;
    var base = row.belief != null ? row.belief : (row.consist != null ? row.consist : 1.5);
    if (base >= 2.3) return a.high;
    if (base <= 1) return a.low;
    return a.mid;
(function () {
  'use strict';
  var POOL = window.POOL || [], AXES = window.AXES || [];
  var AX = {}; AXES.forEach(function (a) { AX[a.id] = a; });
  var app = document.getElementById('app');
  var K = { prog: 'utm3_prog', res: 'utm2_results', theme: 'utm_theme_v1', name: 'utm2_name' };
  var N = 10;
  var SITE = 'أنت تحت المجهر';

  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function otxt(o) { return typeof o === 'string' ? o : (o && o.t != null ? String(o.t) : ''); }
  /* ---------- light confetti on result (skipped for reduced-motion) ---------- */
  function confetti() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var host = document.createElement('div');
      host.className = 'confetti-layer';
      var colors = ['#c9a86a', '#e3c890', '#e6dcc8', '#9a7736'];
      var n = (window.innerWidth < 480) ? 24 : 38;
      for (var i = 0; i < n; i++) {
        var p = document.createElement('i');
        p.style.left = (Math.random() * 100).toFixed(2) + '%';
        p.style.background = colors[i % colors.length];
        p.style.animationDelay = (Math.random() * 0.35).toFixed(2) + 's';
        p.style.animationDuration = (1.1 + Math.random() * 0.7).toFixed(2) + 's';
        p.style.width = (4 + Math.random() * 4).toFixed(1) + 'px';
        p.style.height = (7 + Math.random() * 6).toFixed(1) + 'px';
        p.style.opacity = (0.45 + Math.random() * 0.45).toFixed(2);
        host.appendChild(p);
      }
      document.body.appendChild(host);
      setTimeout(function () { if (host.parentNode) host.parentNode.removeChild(host); }, 2200);
    } catch (e) {}
  }

  /* ---------- soft generated sounds (Web Audio, no files) ---------- */
  var AC = null;
  function actx() {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!AC) AC = new C();
      if (AC.state === 'suspended' && AC.resume) AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function note(c, f, t0, dur, peak) {
    var o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'sine'; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.value = 2200;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(lp); lp.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function sfx(kind) {
    var c = actx(); if (!c) return;
    try {
      var t = c.currentTime + 0.01;
      if (kind === 'tap') { note(c, 523.25, t, 0.15, 0.045); note(c, 783.99, t + 0.06, 0.18, 0.03); }
      else if (kind === 'reveal') { note(c, 392, t, 0.45, 0.05); note(c, 523.25, t + 0.12, 0.45, 0.045); note(c, 659.25, t + 0.24, 0.6, 0.04); }
      else if (kind === 'share') { note(c, 659.25, t, 0.2, 0.045); note(c, 987.77, t + 0.1, 0.26, 0.035); }
    } catch (e) {}
  }

  /* ---------- welcome voice: plays once, on the first tap ---------- */
  var WA = null, muted = read('utm3_mute', false);
  function playWelcome() {
    try {
      if (muted || !window.WELCOME_SRC) return;
      if (window.sessionStorage && sessionStorage.getItem('utm3_welcomed')) return;
      if (window.sessionStorage) sessionStorage.setItem('utm3_welcomed', '1');
      if (!WA) { WA = new Audio(window.WELCOME_SRC); WA.preload = 'auto'; WA.volume = 0.9; }
      var pr = WA.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function paintMute() {
    var b = document.getElementById('muteBtn'); if (!b) return;
    var l = b.querySelector('.theme-label'); if (l) l.textContent = muted ? 'الصوت مقفول' : 'الصوت';
    b.setAttribute('aria-label', muted ? 'تشغيل صوت الترحيب' : 'كتم صوت الترحيب');
  }
  function toggleMute() {
    muted = !muted; write('utm3_mute', muted);
    try { if (muted && WA) { WA.pause(); WA.currentTime = 0; } } catch (e) {}
    paintMute();
  }
  document.addEventListener('click', function firstTap() { playWelcome(); document.removeEventListener('click', firstTap); }, false);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mean(a) { if (!a.length) return 0; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function siteUrl() { return location.origin + location.pathname; }

  function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); var b = document.getElementById('themeBtn'); if (b) b.querySelector('.theme-label').textContent = t === 'night' ? 'ليلي' : 'نهاري'; }
  function toggleTheme() { var t = document.documentElement.getAttribute('data-theme') === 'night' ? 'day' : 'night'; write(K.theme, t); applyTheme(t); }
  applyTheme(read(K.theme, 'night'));

  var run = null;
  function newSession() {
    var byAx = {}; POOL.forEach(function (q) { (byAx[q.ax] = byAx[q.ax] || []).push(q); });
    var chosen = [], used = {};
    function take(list, n) {
      var out = [], arr = shuffle(list.slice());
      for (var i = 0; i < arr.length && out.length < n; i++) {
        var q = arr[i];
        if (!used[q.id]) { used[q.id] = 1; out.push(q); }
      }
      return out;
    }
    /* 3 محاور عادية: جملة عن النفس + موقف، ثم 3 معضلات أخلاقية، والباقي مواقف */
    var others = shuffle(Object.keys(byAx).filter(function (a) { return a !== 'moral' && byAx[a].length >= 3; })).slice(0, 3);
    others.forEach(function (a) {
      take(byAx[a].filter(function (q) { return q.t === 'b'; }), 1).forEach(function (q) { chosen.push(q); });
      take(byAx[a].filter(function (q) { return q.t === 'a'; }), 1).forEach(function (q) { chosen.push(q); });
    });
    if (byAx.moral) take(byAx.moral.filter(function (q) { return q.t === 'a'; }), 3).forEach(function (q) { chosen.push(q); });
    var sit = shuffle(POOL.filter(function (q) { return q.t === 'a' && !used[q.id]; }));
    while (chosen.length < N && sit.length) { var s1 = sit.pop(); if (!used[s1.id]) { used[s1.id] = 1; chosen.push(s1); } }
    var rest = shuffle(POOL.filter(function (q) { return !used[q.id]; }));
    while (chosen.length < N && rest.length) { var s2 = rest.pop(); used[s2.id] = 1; chosen.push(s2); }
    return { qs: shuffle(chosen), i: 0, ans: [] };
  }
  function saveProg() { write(K.prog, { ids: run.qs.map(function (q) { return q.id; }), i: run.i, ans: run.ans }); }

  function analyse(qs, ans) {
    var byAx = {};
    qs.forEach(function (q, i) {
      var v = ans[i]; if (v == null) return;
      var o = byAx[q.ax] = byAx[q.ax] || { b: [], a: [], items: [] };
      if (q.t === 'b') o.b.push(v); else o.a.push(v);
      o.items.push({ q: q, v: v });
    });
    var rows = Object.keys(byAx).map(function (ax) {
      var o = byAx[ax];
      var belief = o.b.length ? mean(o.b) : null;
      var act = o.a.length ? mean(o.a) : null;
      var consist = act == null ? null : (3 - act);
      return { ax: ax, belief: belief, act: act, consist: consist, gap: (belief != null && consist != null) ? (belief - consist) : null, items: o.items };
    });
    rows.sort(function (x, y) { return Math.abs(y.gap || 0) - Math.abs(x.gap || 0); });
    return rows;
  }
  function band(row) {
    var a = AX[row.ax];
    if (row.gap != null && row.gap >= 0.75) return a.over;
    if (row.gap != null && row.gap <= -0.75) return a.under;
    var base = row.belief != null ? row.belief : (row.consist != null ? row.consist : 1.5);
    if (base >= 2.3) return a.high;
    if (base <= 1) return a.low;
    return a.mid;
  }
  function bestWorst(rows) {
    var withScore = rows.map(function (r) {
      var s = (r.belief != null && r.consist != null) ? (r.belief + r.consist) / 2 : (r.belief != null ? r.belief : r.consist);
      return { r: r, s: s == null ? 1.5 : s };
    }).sort(function (x, y) { return y.s - x.s; });
    return { top: withScore[0] ? withScore[0].r : null, low: withScore[withScore.length - 1] ? withScore[withScore.length - 1].r : null };
  }
  function evidence(row) {
    if (!row) return null;
    var b = null, a = null;
    row.items.forEach(function (it) { if (it.q.t === 'b' && (!b || it.v > b.v)) b = it; });
    row.items.forEach(function (it) { if (it.q.t === 'a' && (!a || it.v > a.v)) a = it; });
    if (!b || !a) return null;
    return { claim: otxt(b.q.o[b.v]), claimQ: b.q.q, act: otxt(a.q.o[a.v]), actQ: a.q.q };
  }
  function buildResult(qs, ans, name) {
    var rows = analyse(qs, ans);
    var top = rows[0];
    var bw = bestWorst(rows);
    var title = top && top.gap != null && Math.abs(top.gap) >= 0.75
      ? (top.gap > 0 ? 'المسافة بين قولك وفعلك: ' + AX[top.ax].name : 'أنت أفضل مما تقول عن نفسك: ' + AX[top.ax].name)
      : (bw.top ? 'أقرب شيء إلى ما أنت عليه: ' + AX[bw.top.ax].name : 'تحليل جلستك');
    var ev = evidence(top);
    var out = {
      id: 'r' + Date.now(), at: Date.now(), n: qs.length, name: name || '',
      title: title, lines: rows.slice(0, 3).map(band),
      contra: (ev && top && top.gap != null) ? { text: top.gap > 0 ? AX[top.ax].over : AX[top.ax].under, claim: ev.claim, claimQ: ev.claimQ, act: ev.act, actQ: ev.actQ } : null,
      rev: (bw.low ? AX[bw.low.ax].rev : []).concat(top ? AX[top.ax].rev.slice(0, 1) : []),
      final: top ? AX[top.ax].final : '',
      strong: bw.top ? AX[bw.top.ax].high : ''
    };
    var all = read(K.res, []); all.push(out); write(K.res, all.slice(-30));
    return out;
  }

  /* ---------- share image ---------- */
  function makeImage(r) {
    var W = 1080, H = 1350, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#0b0a09'; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W / 2, 260, 40, W / 2, 260, 620);
    g.addColorStop(0, 'rgba(201,168,106,0.20)'); g.addColorStop(1, 'rgba(11,10,9,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, 760);
    x.strokeStyle = 'rgba(201,168,106,0.45)'; x.lineWidth = 3;
    x.strokeRect(60, 60, W - 120, H - 120);
    x.textAlign = 'center'; x.direction = 'rtl';
    x.fillStyle = '#c9a86a'; x.font = '500 40px "IBM Plex Sans Arabic", sans-serif';
    x.fillText('أنت تحت المجهر', W / 2, 190);
    x.fillStyle = 'rgba(236,227,211,0.55)'; x.font = '300 22px "IBM Plex Sans Arabic", sans-serif';
    x.fillText('YOU UNDER THE MICROSCOPE', W / 2, 235);
    x.fillStyle = '#ece3d3'; x.font = '700 58px "Amiri", serif';
    var name = r.name ? 'يا ' + r.name : 'تحليلك';
    x.fillText(name, W / 2, 400);
    x.fillStyle = '#c9a86a'; x.font = '500 40px "IBM Plex Sans Arabic", sans-serif';
    wrap(x, r.title, W / 2, 520, W - 220, 62);
    x.fillStyle = '#ded3c0'; x.font = '400 30px "IBM Plex Sans Arabic", sans-serif';
    wrap(x, (r.lines[0] || '').slice(0, 190), W / 2, 760, W - 240, 48);
    if (r.contra) {
      x.fillStyle = 'rgba(236,227,211,0.72)'; x.font = '300 26px "IBM Plex Sans Arabic", sans-serif';
      wrap(x, '«' + r.contra.claim + '» … ثم «' + r.contra.act + '»', W / 2, 1010, W - 260, 42);
    }
    x.fillStyle = 'rgba(236,227,211,0.5)'; x.font = '300 24px "IBM Plex Sans Arabic", sans-serif';
    x.fillText(siteUrl().replace(/^https?:\/\//, ''), W / 2, H - 170);
    x.fillStyle = 'rgba(201,168,106,0.75)'; x.font = '400 22px "IBM Plex Sans Arabic", sans-serif';
    x.fillText('( فكرة Mohamed Fawzy )', W / 2, H - 110);
    return c.toDataURL('image/png');
  }
  function wrap(ctx, text, cx, y, maxW, lh) {
    var words = String(text).split(' '), line = '', lines = [];
    words.forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    lines.slice(0, 6).forEach(function (l, i) { ctx.fillText(l, cx, y + i * lh); });
  }

  /* ---------- views ---------- */
  function viewHome() {
    var savedName = read(K.name, '');
    return '<section class="view"><div class="hero">' +
      '<div class="hero-reticle" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<h1>أنت تحت المجهر</h1>' +
      '<span class="latin">YOU UNDER THE MICROSCOPE</span>' +
      '<p class="tagline">تعتقد أنك تعرف نفسك جيدًا؟ لنختبر ذلك.</p>' +
      '<p class="foot-author" style="margin:14px 0 0;font-size:14px;letter-spacing:.3px">( فكرة Mohamed Fawzy )</p>' +
      '<p class="foot-fb-line" style="margin:4px 0 0;font-size:12px"><a class="foot-fb" href="https://www.facebook.com/mohamedfawzyelsisy1" target="_blank" rel="noopener">فيسبوك</a></p>' +
      '<p class="lede" style="margin-top:18px">عشر أسئلة تُختار لك عشوائيًا من بنك أسئلة كبير. لا نتيجة قبل السؤال الأخير، والتحليل يُبنى من إجاباتك أنت.</p>' +
      '<div class="hero-cta"><a class="btn big" href="#/n">' + (savedName ? 'ابدأ جلسة جديدة' : 'ابدأ الجلسة') + '</a></div>' +
      '</div></section>';
  }
  function viewName() {
    var savedName = read(K.name, '');
    return '<section class="view"><div class="wrap name-wrap">' +
      '<span class="kicker">قبل أن نبدأ</span>' +
      '<h2 class="name-title">ما اسمك؟</h2>' +
      '<p class="name-sub">سنستخدمه في تحليلك فقط، ويبقى على جهازك.</p>' +
      '<input id="nameInput" class="name-input" type="text" maxlength="24" autocomplete="off" placeholder="اكتب اسمك" value="' + esc(savedName) + '">' +
      '<div class="btn-row" style="margin-top:18px"><button class="btn big" data-act="setname">ابدأ الأسئلة</button></div>' +
      '<p class="q-note" style="margin-top:16px">١٠ أسئلة، بلا مؤقت. أجب بأقرب شيء إليك، لا بالشيء الذي تتمنى أن يكون صحيحًا.</p>' +
      '</div></section>';
  }
  function viewSession() {
    if (!run) { run = newSession(); }
    var q = run.qs[run.i];
    var pct = Math.round((run.i / run.qs.length) * 100);
    var sit = q.t === 'a';
    var kicker = sit ? (q.ax === 'moral' ? 'معضلة أخلاقية' : 'موقف') : 'عن نفسك';
    var ask = sit ? (q.ax === 'moral' ? 'ماذا تختار؟' : 'ماذا تفعل؟') : 'إلى أي مدى توافق؟';
    var h = '<section class="view"><div class="wrap q-wrap">' +
      '<div class="q-head"><span class="q-count"><bdi dir="ltr">' + (run.i + 1) + ' / ' + run.qs.length + '</bdi></span><span class="q-axis">' + esc(AX[q.ax] ? AX[q.ax].name : '') + '</span></div>' +
      '<div class="q-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="q-card"><span class="q-kicker">' + kicker + '</span><p class="q-text">' + esc(q.q) + '</p><p class="q-ask">' + ask + '</p><div class="opts">';
    q.o.forEach(function (o, idx) {
      h += '<button class="opt" data-act="ans" data-v="' + idx + '"><span class="opt-n">' + (idx + 1) + '</span><span>' + esc(otxt(o)) + '</span></button>';
    });
    h += '</div></div></div></section>';
    return h;
  }
  function viewResult(id) {
    var all = read(K.res, []), r = null;
    for (var i = all.length - 1; i >= 0; i--) if (all[i].id === id) r = all[i];
    if (!r) return '<section class="view"><div class="wrap" style="padding-top:40px"><p class="empty">لا توجد نتيجة بهذا الرقم. <a href="#/" style="color:var(--gold)">ابدأ جلسة جديدة</a>.</p></div></section>';
    var who = r.name ? 'يا ' + esc(r.name) + '،' : '';
    var shareText = (r.name ? r.name + ' — ' : '') + r.title + '\n' + SITE + '\n' + siteUrl();
    var h = '<section class="view"><div class="wrap res-wrap">' +
      '<div class="res-head"><span class="kicker">تحليل جلستك</span>' +
      (who ? '<p class="res-hello">' + who + '</p>' : '') +
      '<h1 class="res-title">' + esc(r.title) + '</h1></div>' +
      '<div class="block"><h3>ما ظهر في إجاباتك</h3>';
    r.lines.forEach(function (l) { h += '<p>' + esc(l) + '</p>'; });
    h += '</div>';
    if (r.contra) {
      h += '<div class="block contra-block"><h3>التناقض</h3><p>' + esc(r.contra.text) + '</p>' +
        '<div class="ev"><p class="ev-q">' + esc(r.contra.claimQ) + '</p><p class="ev-a">اخترت: «' + esc(r.contra.claim) + '»</p>' +
        '<p class="ev-q">' + esc(r.contra.actQ) + '</p><p class="ev-a">ثم اخترت: «' + esc(r.contra.act) + '»</p></div></div>';
    }
    if (r.strong) h += '<div class="block"><h3>ما تستند إليه</h3><p>' + esc(r.strong) + '</p></div>';
    if (r.rev && r.rev.length) {
      h += '<div class="block"><h3>ما يستحق المراجعة</h3><ul class="list">';
      r.rev.forEach(function (x) { h += '<li>' + esc(x) + '</li>'; });
      h += '</ul></div>';
    }
    if (r.final) h += '<div class="block final-block"><h3>سؤال أخير</h3><p class="final-q">' + esc(r.final) + '</p></div>';
    h += '<div class="block share-block"><h3>شارك نتيجتك</h3><p>أرسل التحليل لصديق، أو احفظ الصورة.</p>' +
      '<div class="btn-row"><button class="btn small" data-act="share" data-id="' + r.id + '">مشاركة</button>' +
      '<a class="btn ghost small" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText) + '">واتساب</a>' +
      '<button class="btn ghost small" data-act="img" data-id="' + r.id + '">حفظ الصورة</button></div></div>';
    h += '<div class="btn-row" style="margin-top:26px"><a class="btn" href="#/n" data-act="restart">جلسة أخرى بأسئلة مختلفة</a><a class="btn ghost" href="#/">الرئيسية</a></div>';
    h += '<p class="q-note" style="margin-top:18px">تحليل هذه الجلسة محفوظ على جهازك وحده. لا سيرفر ولا حساب.</p>';
    h += '</div></section>';
    return h;
  }

  var lastResHash = null;
  function render() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var html = '';
    if (h.indexOf('/r/') === 0) {
      html = viewResult(h.slice(3));
      if (h !== lastResHash) { lastResHash = h; sfx('reveal'); confetti(); }
    }
    else if (h === '/s') html = viewSession();
    else if (h === '/n') html = viewName();
    else html = viewHome();
    app.innerHTML = html;
    window.scrollTo(0, 0);
    var ni = document.getElementById('nameInput');
    if (ni) setTimeout(function () { ni.focus(); }, 120);
  }
  function resultById(id) { var all = read(K.res, []); for (var i = all.length - 1; i >= 0; i--) if (all[i].id === id) return all[i]; return null; }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'setname') {
      var v = (document.getElementById('nameInput') || {}).value || '';
      v = v.trim().slice(0, 24);
      write(K.name, v);
      run = newSession(); saveProg();
      location.hash = '#/s'; render(); return;
    }
    if (act === 'restart') { run = newSession(); saveProg(); }
    else if (act === 'ans') {
      sfx('tap');
      var vv = parseInt(el.getAttribute('data-v'), 10);
      run.ans[run.i] = vv;
      run.i++;
      if (run.i >= run.qs.length) {
        var r = buildResult(run.qs, run.ans, read(K.name, ''));
        run = null; write(K.prog, null);
        location.hash = '#/r/' + r.id;
        return;
      }
      saveProg(); render(); return;
    }
    else if (act === 'img') {
      sfx('share');
      var rr = resultById(el.getAttribute('data-id'));
      if (!rr) return;
      var a = document.createElement('a');
      a.href = makeImage(rr); a.download = 'nataeij-under-the-microscope.png'; a.click();
    }
    else if (act === 'share') {
      sfx('share');
      var rs = resultById(el.getAttribute('data-id'));
      if (!rs) return;
      var txt = (rs.name ? rs.name + ' — ' : '') + rs.title + '\n' + SITE + '\n' + siteUrl();
      if (navigator.share) { navigator.share({ title: SITE, text: txt }).catch(function () {}); }
      else { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); }
    }
  });
  var tb = document.getElementById('themeBtn');
  if (tb) tb.addEventListener('click', toggleTheme);
  (function addMute() {
    var head = document.querySelector('.site-head');
    if (!head || document.getElementById('muteBtn')) return;
    var b = document.createElement('button');
    b.id = 'muteBtn'; b.type = 'button'; b.className = 'theme-btn mute-btn';
    b.innerHTML = '<span class="theme-dot" aria-hidden="true"></span><span class="theme-label">الصوت</span>';
    b.addEventListener('click', toggleMute);
    if (tb && tb.parentNode === head) head.insertBefore(b, tb); else head.appendChild(b);
    paintMute();
  })();
  window.addEventListener('hashchange', render);
  render();
})();
