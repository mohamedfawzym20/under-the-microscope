/* أنت تحت المجهر — المحرك: جلسة من ١٠ أسئلة ثم تحليل */
(function () {
  'use strict';
  var POOL = window.POOL || [], AXES = window.AXES || [];
  var AX = {}; AXES.forEach(function (a) { AX[a.id] = a; });
  var app = document.getElementById('app');
  var K = { prog: 'utm2_prog', res: 'utm2_results', theme: 'utm_theme_v1' };
  var N = 10;

  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mean(a) { if (!a.length) return 0; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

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
    return { claim: b.q.o[b.v].t, claimQ: b.q.q, act: a.q.o[a.v].t, actQ: a.q.q };
  }
  function buildResult(qs, ans) {
    var rows = analyse(qs, ans);
    var top = rows[0];
    var bw = bestWorst(rows);
    var title = top && top.gap != null && Math.abs(top.gap) >= 0.75
      ? (top.gap > 0 ? 'المسافة بين قولك وفعلك: ' + AX[top.ax].name : 'أنت أفضل مما تقول عن نفسك: ' + AX[top.ax].name)
      : (bw.top ? 'أقرب شيء إلى ما أنت عليه: ' + AX[bw.top.ax].name : 'تحليل جلستك');
    var lines = rows.slice(0, 3).map(band);
    var ev = evidence(top);
    var out = {
      id: 'r' + Date.now(), at: Date.now(), n: qs.length,
      title: title, lines: lines,
      contra: (ev && top && top.gap != null) ? { text: top.gap > 0 ? AX[top.ax].over : AX[top.ax].under, claim: ev.claim, claimQ: ev.claimQ, act: ev.act, actQ: ev.actQ } : null,
      rev: (bw.low ? AX[bw.low.ax].rev : []).concat(top ? AX[top.ax].rev.slice(0, 1) : []),
      final: top ? AX[top.ax].final : '',
      strong: bw.top ? AX[bw.top.ax].high : '',
      rows: rows.map(function (r) { return { ax: r.ax, name: AX[r.ax].name, belief: r.belief, consist: r.consist, gap: r.gap }; })
    };
    var all = read(K.res, []); all.push(out); write(K.res, all.slice(-30));
    return out;
  }

  function viewHome() {
    return '<section class="view"><div class="hero">' +
      '<div class="hero-reticle" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<h1>أنت تحت المجهر</h1>' +
      '<span class="latin">YOU UNDER THE MICROSCOPE</span>' +
      '<p class="tagline">تعتقد أنك تعرف نفسك جيدًا؟ لنختبر ذلك.</p>' +
      '<p class="foot-author" style="margin:14px 0 0;font-size:14px;letter-spacing:.3px">( فكرة Mohamed Fawzy )</p>' +
      '<p class="lede" style="margin-top:18px">عشر أسئلة تُختار لك عشوائيًا من بنك أسئلة كبير. لا نتيجة قبل السؤال الأخير، والتحليل يُبنى من إجاباتك أنت.</p>' +
      '<div class="hero-cta"><a class="btn big" href="#/s" data-act="start">ابدأ الجلسة</a></div>' +
      '</div></section>';
  }
  function viewSession() {
    if (!run) { run = newSession(); }
    var q = run.qs[run.i];
    var pct = Math.round((run.i / run.qs.length) * 100);
    var h = '<section class="view"><div class="wrap q-wrap">' +
      '<div class="q-head"><span class="q-count">' + (run.i + 1) + ' من ' + run.qs.length + '</span></div>' +
      '<div class="q-bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="q-card"><p class="q-text">' + esc(q.q) + '</p><div class="opts">';
    q.o.forEach(function (o, idx) {
      h += '<button class="opt" data-act="ans" data-v="' + idx + '"><span class="opt-n">' + (idx + 1) + '</span><span>' + esc(o.t) + '</span></button>';
    });
    h += '</div></div></div></section>';
    return h;
  }
  function viewResult(id) {
    var all = read(K.res, []), r = null;
    for (var i = all.length - 1; i >= 0; i--) if (all[i].id === id) r = all[i];
    if (!r) return '<section class="view"><div class="wrap" style="padding-top:40px"><p class="empty">لا توجد نتيجة بهذا الرقم. <a href="#/" style="color:var(--gold)">ابدأ جلسة جديدة</a>.</p></div></section>';
    var h = '<section class="view"><div class="wrap res-wrap">' +
      '<div class="res-head"><span class="kicker">تحليل جلستك</span><h1 class="res-title">' + esc(r.title) + '</h1></div>' +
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
    h += '<div class="btn-row" style="margin-top:26px"><a class="btn" href="#/s" data-act="start">جلسة أخرى بأسئلة مختلفة</a><a class="btn ghost" href="#/">الرئيسية</a></div>';
    h += '<p class="q-note" style="margin-top:18px">تحليل هذه الجلسة محفوظ على جهازك وحده. لا سيرفر ولا حساب.</p>';
    h += '</div></section>';
    return h;
  }

  function render() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var html = '';
    if (h.indexOf('/r/') === 0) html = viewResult(h.slice(3));
    else if (h === '/s') html = viewSession();
    else html = viewHome();
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'start') { run = newSession(); saveProg(); }
    else if (act === 'ans') {
      var v = parseInt(el.getAttribute('data-v'), 10);
      run.ans[run.i] = v;
      run.i++;
      if (run.i >= run.qs.length) {
        var r = buildResult(run.qs, run.ans);
        run = null; write(K.prog, null);
        location.hash = '#/r/' + r.id;
        return;
      }
      saveProg(); render(); return;
    }
  });
  var tb = document.getElementById('themeBtn');
  if (tb) tb.addEventListener('click', toggleTheme);
  window.addEventListener('hashchange', render);
  render();
})();
