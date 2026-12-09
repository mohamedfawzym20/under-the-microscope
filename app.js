/* أنت تحت المجهر — المحرك والواجهات */
(function () {
  'use strict';

  var TESTS = window.TESTS || [];
  var CATS = window.CATS || [];
  var CATMAP = window.CATMAP || {};
  var SCEN = window.SCENARIOS || [];
  var CONTRA = window.CONTRA || [];
  var DAILY = window.DAILY || [];
  var AUTHOR = window.SITE_AUTHOR || '';
  var SITE = window.SITE_NAME || 'أنت تحت المجهر';

  var app = document.getElementById('app');
  var K = { res: 'utm_results_v1', theme: 'utm_theme_v1', daily: 'utm_daily_v1', prog: 'utm_prog_v1', contra: 'utm_contra_v1' };

  /* ---------- storage ---------- */
  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mean(a) { if (!a.length) return 0; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function testById(id) { for (var i = 0; i < TESTS.length; i++) if (TESTS[i].id === id) return TESTS[i]; return null; }
  function catName(id) { return (CATMAP[id] && CATMAP[id].name) || id; }
  function qCount(t) { return t.qs.length; }
  function totalQuestions() { var n = 0; TESTS.forEach(function (t) { n += t.qs.length; }); return n; }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; } return Math.abs(h); }
  function todayKey() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmtDate(ts) { var d = new Date(ts); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function siteUrl() { return location.origin + location.pathname; }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('on'); });
    setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 400); }, 2200);
  }

  /* ---------- theme ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    var b = document.getElementById('themeBtn');
    if (b) {
      b.querySelector('.theme-label').textContent = t === 'night' ? 'ليلي' : 'نهاري';
      b.setAttribute('aria-label', t === 'night' ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي');
      var meta = document.querySelector('meta[name=theme-color]');
      if (meta) meta.setAttribute('content', t === 'night' ? '#0b0a09' : '#f3ede2');
    }
  }
  applyTheme(read(K.theme, 'night'));

  /* ================= analysis engine ================= */
  function analyze(test, answers) {
    var bv = [], av = [], bel = [], act = [];
    test.qs.forEach(function (q, i) {
      var o = q.o[answers[i]];
      if (!o) return;
      if (q.t === 'b') { bv.push(o.v); bel.push({ i: i, v: o.v, q: q.q, t: o.t }); }
      else { av.push(o.v); act.push({ i: i, v: o.v, q: q.q, t: o.t }); }
    });
    var belief = mean(bv), action = mean(av), gap = belief - action;
    var key;
    if (gap >= 0.75) key = 'over';
    else if (gap <= -0.75) key = 'under';
    else key = action >= 1.55 ? 'chigh' : 'clow';

    var arch = (test.arch && test.arch[key]) || { title: 'نتيجتك', body: '' };
    var byV = function (a, dir) { return a.slice().sort(function (x, y) { return dir * (y.v - x.v); })[0]; };
    var topBel = byV(bel, 1), lowAct = byV(act, -1), topAct = byV(act, 1), lowBel = byV(bel, -1);

    var evidence = [];
    if (key === 'over') {
      if (topBel) evidence.push({ q: topBel.q, t: topBel.t, note: 'ما تقوله عن نفسك' });
      if (lowAct) evidence.push({ q: lowAct.q, t: lowAct.t, note: 'ما يظهر في تصرفك' });
    } else if (key === 'under') {
      if (lowBel) evidence.push({ q: lowBel.q, t: lowBel.t, note: 'كيف تصف نفسك' });
      if (topAct) evidence.push({ q: topAct.q, t: topAct.t, note: 'ما تفعله فعلًا' });
    } else {
      var two = act.slice().sort(function (x, y) { return (key === 'chigh' ? y.v - x.v : x.v - y.v); }).slice(0, 2);
      two.forEach(function (e) { evidence.push({ q: e.q, t: e.t, note: 'من إجاباتك' }); });
    }

    var intensity = action;
    var high = intensity >= 1.55;
    var str = test.str || [], rev = test.rev || [];
    var strengths = high ? [str[0], str[1]] : [str[2], str[1]];
    var review = high ? [rev[0], rev[1]] : [rev[2], rev[1]];

    return {
      key: key, belief: belief, action: action, gap: gap, intensity: intensity,
      title: arch.title, body: arch.body,
      contra: (test.contra && test.contra[key]) || '',
      evidence: evidence.filter(function (e) { return e && e.t; }),
      strengths: strengths.filter(Boolean), review: review.filter(Boolean),
      quote: test.quote || '', final: test.final || '',
      consistency: Math.round(Math.max(0, 100 - Math.abs(gap) / 3 * 100))
    };
  }

  /* ================= cards ================= */
  function testCard(t) {
    var tags = '';
    if (t.flags && t.flags.indexOf('controversial') >= 0) tags = '<span class="tag">مثير للجدل</span>';
    else if (t.flags && t.flags.indexOf('harsh') >= 0) tags = '<span class="tag">نتيجة قد لا تعجبك</span>';
    return '<a class="card" href="#/test/' + t.id + '">' +
      '<div class="cat">' + esc(catName(t.cat)) + '</div>' +
      '<h3>' + esc(t.title) + '</h3>' +
      '<p>' + esc(t.desc) + '</p>' +
      '<div class="meta"><span>' + qCount(t) + ' أسئلة</span><i class="dot"></i><span>' + t.mins + ' دقائق</span>' + tags + '</div>' +
      '</a>';
  }

  /* ================= home ================= */
  function viewHome() {
    var feat = TESTS.filter(function (t) { return t.flags && t.flags.indexOf('featured') >= 0; });
    if (feat.length < 3) feat = TESTS.slice(0, 6);
    var contro = TESTS.filter(function (t) { return t.flags && t.flags.indexOf('controversial') >= 0; }).slice(0, 3);
    var harsh = TESTS.filter(function (t) { return t.flags && t.flags.indexOf('harsh') >= 0; }).slice(0, 3);
    var results = read(K.res, []);
    var suggested = [];
    if (results.length) {
      var cats = {};
      results.slice(-3).forEach(function (r) { var t = testById(r.id); if (t) cats[t.cat] = 1; });
      suggested = TESTS.filter(function (t) { return cats[t.cat] && !results.some(function (r) { return r.id === t.id; }); }).slice(0, 3);
    }

    var h = '<section class="view">';
    h += '<div class="hero">' +
      '<div class="hero-reticle" aria-hidden="true"><span></span><span></span><span></span></div>' +
      '<span class="kicker">اختبارات ومواقف نفسية تفاعلية</span>' +
      '<h1>أنت تحت المجهر</h1>' +
      '<span class="latin">YOU UNDER THE MICROSCOPE</span>' +
      '<p class="tagline">تعتقد أنك تعرف نفسك جيدًا؟ لنختبر ذلك.</p>' +
      '<p class="lede">' + TESTS.length + ' اختبارًا و' + totalQuestions() + ' سؤالًا تقيس المسافة بين ما تقوله عن نفسك وما تفعله حين لا يراك أحد. لا تشخيص، ولا أحكام، ولا نصيحة جاهزة.</p>' +
      '<div class="hero-cta"><a class="btn big" href="#/library">ابدأ المواجهة</a>' +
      '<div class="btn-row"><a class="btn ghost small" href="#/contradiction">اكتشف تناقضك</a><a class="btn ghost small" href="#/test/' + randomId() + '">اختبار عشوائي</a></div></div>' +
      '<div class="hero-meta"><span><b>' + TESTS.length + '</b> اختبار</span><span><b>' + CATS.length + '</b> تصنيفًا</span><span><b>' + SCEN.length + '</b> موقفًا واقعيًا</span><span>بلا تسجيل</span></div>' +
      '</div>';

    h += sec('اختبارات مميزة', 'اختبارات مكتوبة بعناية، كل واحد يقيس شيئًا مختلفًا.', feat.slice(0, 6).map(testCard).join(''), '#/library', 'كل الاختبارات');
    if (contro.length) h += sec('الأكثر إثارة للجدل', 'أسئلة يختلف الناس حولها، وتكشف أين تقف أنت.', contro.map(testCard).join(''));
    if (harsh.length) h += sec('اختبارات قد لا تعجبك نتائجها', 'دخلها وأنت متأكد، واخرج وأنت تفكر.', harsh.map(testCard).join(''));

    h += '<section class="sec"><div class="wrap"><div class="sec-head"><div><h2>ثلاثة أبواب أخرى</h2><p class="sub">الموقع ليس اختبارات فقط.</p></div></div><div class="grid">' +
      entry('#/contradiction', 'اكتشف تناقضك', 'أسئلة متباعدة، ثم تحليل يربط إجاباتك ببعضها ويكشف المسافة بين اعتقادك وسلوكك.') +
      entry('#/scenarios', 'ماذا ستفعل؟', SCEN.length + ' موقفًا واقعيًا تختار فيه رد فعلك، وتحصل على تحليل للدوافع خلف اختيارك.') +
      entry('#/daily', 'تحدي المواجهة', 'سؤال نفسي واحد كل يوم، وإجاباتك محفوظة على جهازك، ويوم متواصل تحدّي.') +
      '</div></div></section>';

    if (suggested.length) h += sec('مقترح لك', 'مبني على الاختبارات التي أنهيتها.', suggested.map(testCard).join(''));

    h += '<section class="sec"><div class="wrap"><div class="about-block">' +
      '<h2 style="font-family:var(--serif);color:var(--beige);font-size:26px;margin:0 0 14px">عن الموقع</h2>' +
      '<p>«أنت تحت المجهر» موقع عربي للأسئلة الصعبة: لا يقول لك إنك طيب أو سيئ، بل يعرض عليك المسافة بين ما تقوله عن نفسك وما تفعله حين لا يراقبك أحد.</p>' +
      '<p>كل اختبار مكتوب يدويًا، وكل تحليل يُبنى من إجاباتك أنت: الأسئلة التي اخترتها، والتناقض الذي ظهر بينها. لا شيء هنا يُرسل إلى سيرفر، ولا حساب ولا تسجيل.</p>' +
      '</div></div></section>';

    h += '</section>';
    return h;
  }
  function sec(title, sub, cards, moreHref, moreText) {
    return '<section class="sec"><div class="wrap"><div class="sec-head"><div><h2>' + esc(title) + '</h2><p class="sub">' + esc(sub) + '</p></div>' +
      (moreHref ? '<a class="more" href="' + moreHref + '">' + esc(moreText || 'المزيد') + '</a>' : '') +
      '</div><div class="grid">' + cards + '</div></div></section>';
  }
  function entry(href, title, desc) {
    return '<a class="card" href="' + href + '"><h3>' + esc(title) + '</h3><p>' + esc(desc) + '</p><div class="meta"><span>ابدأ</span></div></a>';
  }
  function randomId() { return TESTS[Math.floor(Math.random() * TESTS.length)].id; }

  /* ================= library ================= */
  var filterCat = 'all';
  function viewLibrary() {
    var list = filterCat === 'all' ? TESTS : TESTS.filter(function (t) { return t.cat === filterCat; });
    var chips = '<button class="chip' + (filterCat === 'all' ? ' on' : '') + '" data-act="filter" data-cat="all">الكل (' + TESTS.length + ')</button>';
    CATS.forEach(function (c) {
      var n = TESTS.filter(function (t) { return t.cat === c.id; }).length;
      chips += '<button class="chip' + (filterCat === c.id ? ' on' : '') + '" data-act="filter" data-cat="' + c.id + '">' + esc(c.name) + ' (' + n + ')</button>';
    });
    var h = '<section class="view"><div class="wrap" style="padding-top:26px">' +
      '<div class="sec-head"><div><h2>مكتبة الاختبارات</h2><p class="sub">' + list.length + ' اختبارًا في ' + CATS.length + ' تصنيفًا. كل اختبار 7 أسئلة أو أكثر، والتحليل مبني على إجاباتك لا على قالب.</p></div></div>' +
      '<div class="chips">' + chips + '</div>' +
      '<div class="grid">' + list.map(testCard).join('') + '</div>' +
      '</div></section>';
    return h;
  }

  /* ================= test runner ================= */
  var run = null;
  function startTest(id) {
    var t = testById(id);
    if (!t) return;
    var prog = read(K.prog, null);
    if (prog && prog.id === id && prog.answers && prog.i > 0 && prog.i < t.qs.length) {
      run = { id: id, i: prog.i, answers: prog.answers.slice() };
    } else {
      run = { id: id, i: 0, answers: [] };
    }
    render();
  }
  function viewTest(id) {
    var t = testById(id);
    if (!t) return '<div class="wrap"><p class="empty">الاختبار غير موجود.</p></div>';
    if (!run || run.id !== id) startTest(id);
    if (!run) return '';
    var i = run.i, q = t.qs[i];
    if (!q) { finishTest(t); return ''; }
    var pct = Math.round((i / t.qs.length) * 100);
    var opts = q.o.map(function (o, k) {
      return '<button class="opt" data-act="answer" data-k="' + k + '"><span class="k">' + (k + 1) + '</span><span>' + esc(o.t) + '</span></button>';
    }).join('');
    return '<section class="view"><div class="wrap"><div class="runner">' +
      '<div class="run-top"><button class="back" data-act="quit">→ خروج</button><span class="run-count">' + (i + 1) + ' من ' + t.qs.length + '</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="q-anim" id="qbox">' +
      '<div class="q-num">' + esc(catName(t.cat)).toUpperCase() + '</div>' +
      '<h1 class="q-text">' + esc(q.q) + '</h1>' +
      '<p class="q-note">اختر أقرب إجابة لك، لا الإجابة التي تتمنى أن تكون صحيحة.</p>' +
      '<div class="opts">' + opts + '</div>' +
      '</div></div></div></section>';
  }
  function answer(k) {
    var t = testById(run.id);
    run.answers[run.i] = k;
    var box = document.getElementById('qbox');
    if (box) {
      var btns = box.querySelectorAll('.opt');
      if (btns[k]) btns[k].classList.add('sel');
    }
    write(K.prog, { id: run.id, i: run.i + 1, answers: run.answers });
    setTimeout(function () {
      run.i++;
      if (run.i >= t.qs.length) finishTest(t);
      else render();
    }, 230);
  }
  function finishTest(t) {
    var a = analyze(t, run.answers);
    var results = read(K.res, []);
    results = results.filter(function (r) { return r.id !== t.id; });
    results.push({ id: t.id, at: Date.now(), answers: run.answers.slice(), key: a.key, title: a.title });
    write(K.res, results.slice(-200));
    try { localStorage.removeItem(K.prog); } catch (e) {}
    var id = t.id;
    run = null;
    location.hash = '#/result/' + id;
  }

  /* ================= result ================= */
  function viewResult(id) {
    var t = testById(id);
    if (!t) return '<div class="wrap"><p class="empty">لا توجد نتيجة.</p></div>';
    var results = read(K.res, []);
    var r = null;
    for (var i = results.length - 1; i >= 0; i--) if (results[i].id === id) { r = results[i]; break; }
    if (!r) return '<div class="wrap"><p class="empty">لم تُكمل هذا الاختبار بعد. <a href="#/test/' + id + '" style="color:var(--gold)">ابدأه الآن</a>.</p></div>';
    var a = analyze(t, r.answers);
    var related = TESTS.filter(function (x) { return x.cat === t.cat && x.id !== t.id; }).slice(0, 3);
    var alt = related.length ? related : TESTS.filter(function (x) { return x.id !== t.id; }).slice(0, 3);

    var h = '<section class="view"><div class="wrap" style="max-width:720px">';
    h += '<div class="result-hero"><div class="badge">' + esc(catName(t.cat)) + ' · ' + esc(t.title) + '</div>' +
      '<h1>' + esc(a.title) + '</h1>' +
      '<div class="score"><span>اتساقك في هذا الاختبار: ' + a.consistency + '%</span><span>' + (a.key === 'over' ? 'تقول أكثر مما تفعل' : a.key === 'under' ? 'تفعل أكثر مما تعترف' : a.key === 'chigh' ? 'متسق وواضح' : 'متسق وهادئ') + '</span></div></div>';

    h += block('قراءة في إجاباتك', '<p>' + esc(a.body) + '</p>');

    if (a.evidence.length) {
      h += block('من إجاباتك أنت', '<ul class="evidence">' + a.evidence.map(function (e) {
        return '<li><b>«' + esc(e.t) + '»</b><small>' + esc(e.note) + ' · ' + esc(e.q) + '</small></li>';
      }).join('') + '</ul>');
    }
    if (a.contra) h += block('التناقض الذي ظهر', '<p>' + esc(a.contra) + '</p>');
    if (a.strengths.length) h += block('نقاط قوة محتملة', '<ul class="plain">' + a.strengths.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>');
    if (a.review.length) h += block('سلوكيات تستحق المراجعة', '<ul class="plain">' + a.review.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>');
    if (a.quote) h += '<div class="block quote"><p>' + esc(a.quote) + '</p></div>';
    if (a.final) h += '<div class="block final"><h3>سؤال أخير</h3><p>' + esc(a.final) + '</p></div>';

    h += '<div class="block share-box"><h3>شارك نتيجتك</h3>' +
      '<div class="share-preview"><canvas id="shareCanvas" width="1080" height="1350"></canvas></div>' +
      '<div class="share-actions">' +
      '<button class="btn small" data-act="share-download">حفظ الصورة</button>' +
      '<button class="btn ghost small" data-act="share-native">مشاركة</button>' +
      '<a class="btn ghost small" id="waShare" target="_blank" rel="noopener">واتساب</a>' +
      '<a class="btn ghost small" id="fbShare" target="_blank" rel="noopener">فيسبوك</a>' +
      '<button class="btn quiet small" data-act="share-copy">نسخ النص</button>' +
      '</div>' +
      '<p class="q-note" style="margin:12px 0 0">الصورة تُنشأ على جهازك، ولا تُرسل إلى أي مكان.</p></div>';

    h += '<div class="btn-row" style="margin-top:18px"><a class="btn ghost small" href="#/test/' + t.id + '">أعد الاختبار</a><a class="btn ghost small" href="#/library">المكتبة</a><a class="btn small" href="#/test/' + alt[0].id + '">اختبار آخر</a></div>';
    if (alt.length) h += sec('اختبارات قريبة من هذا', 'من نفس التصنيف.', alt.map(testCard).join(''));
    h += '</div></section>';

    pendingShare = { a: a, t: t };
    setTimeout(function () { drawShare(a, t); }, 60);
    return h;
  }
  function block(title, inner) { return '<div class="block"><h3>' + esc(title) + '</h3>' + inner + '</div>'; }

  /* ---------- share image ---------- */
  var pendingShare = null;
  function wrapText(ctx, text, maxW) {
    var words = String(text).split(' '), lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function drawShare(a, t) {
    var cv = document.getElementById('shareCanvas');
    if (!cv) return;
    var W = 1080, H = 1350, c = cv.getContext('2d');
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#0b0a09'; c.fillRect(0, 0, W, H);
    var g = c.createRadialGradient(W / 2, 380, 60, W / 2, 380, 820);
    g.addColorStop(0, 'rgba(201,168,106,.20)'); g.addColorStop(1, 'rgba(11,10,9,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(201,168,106,.28)'; c.lineWidth = 2;
    [430, 330, 230].forEach(function (r) { c.beginPath(); c.arc(W / 2, 380, r, 0, Math.PI * 2); c.stroke(); });
    c.beginPath(); c.arc(W / 2, 380, 8, 0, Math.PI * 2); c.fillStyle = '#c9a86a'; c.fill();
    c.strokeStyle = 'rgba(201,168,106,.22)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(80, 380); c.lineTo(W - 80, 380); c.stroke();

    c.direction = 'rtl'; c.textAlign = 'center';
    c.fillStyle = '#c9a86a'; c.font = '500 30px "IBM Plex Sans Arabic", sans-serif';
    c.fillText('أنت تحت المجهر', W / 2, 120);
    c.fillStyle = 'rgba(166,158,142,.85)'; c.font = '400 20px "IBM Plex Sans Arabic", sans-serif';
    c.fillText('YOU UNDER THE MICROSCOPE', W / 2, 158);

    c.fillStyle = '#e6dcc8'; c.font = '700 66px "Amiri", serif';
    var lines = wrapText(c, a.title, W - 180);
    var y = 560;
    lines.forEach(function (ln) { c.fillText(ln, W / 2, y); y += 88; });

    c.fillStyle = 'rgba(222,213,196,.9)'; c.font = '400 34px "IBM Plex Sans Arabic", sans-serif';
    var ql = wrapText(c, '«' + (a.quote || t.desc) + '»', W - 220).slice(0, 4);
    y += 30;
    ql.forEach(function (ln) { c.fillText(ln, W / 2, y); y += 56; });

    c.fillStyle = 'rgba(166,158,142,.9)'; c.font = '400 26px "IBM Plex Sans Arabic", sans-serif';
    c.fillText(catName(t.cat) + ' · ' + t.title, W / 2, H - 190);
    c.fillStyle = '#c9a86a'; c.font = '500 28px "IBM Plex Sans Arabic", sans-serif';
    c.fillText('اعرف نتيجتك أنت', W / 2, H - 130);
    c.fillStyle = 'rgba(120,111,99,.85)'; c.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
    c.fillText('( فكرة Mohamed Fawzy )', W / 2, H - 70);
  }
  function shareText() {
    if (!pendingShare) return '';
    var a = pendingShare.a, t = pendingShare.t;
    return 'نتيجتي في اختبار «' + t.title + '» على موقع أنت تحت المجهر:\n«' + a.title + '»\n' + siteUrl() + '/#/test/' + t.id;
  }
  function shareDownload() {
    var cv = document.getElementById('shareCanvas');
    if (!cv) return;
    cv.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = 'nataijati.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('تم حفظ الصورة');
    }, 'image/png');
  }
  function shareNative() {
    var cv = document.getElementById('shareCanvas');
    if (!cv) return;
    cv.toBlob(function (blob) {
      var file = new File([blob], 'nataijati.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: shareText() }).catch(function () {});
      } else {
        shareDownload();
      }
    }, 'image/png');
  }
  function shareCopy() {
    var txt = shareText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('تم نسخ النص'); }, function () { toast('تعذّر النسخ، حدّد النص يدويًا'); });
    } else {
      var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('تم نسخ النص'); } catch (e) { toast('تعذّر النسخ'); }
      ta.remove();
    }
  }
  function wireShareLinks() {
    if (!pendingShare) return;
    var t = pendingShare.t;
    var wa = document.getElementById('waShare'), fb = document.getElementById('fbShare');
    if (wa) wa.href = 'https://wa.me/?text=' + encodeURIComponent(shareText());
    if (fb) fb.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(siteUrl() + '/#/test/' + t.id);
  }

  /* ================= contradiction ================= */
  var cState = null;
  function viewContra() {
    var saved = read(K.contra, null);
    if (!cState && saved && saved.answers && saved.answers.length === CONTRA.length * 3) {
      return renderContraResult(saved.answers);
    }
    if (!cState) {
      var h = '<section class="view"><div class="wrap" style="max-width:700px;padding-top:30px">' +
        '<div class="sec-head"><div><h2>اكتشف تناقضك</h2><p class="sub">هذا ليس اختبارًا. هذه أسئلة متباعدة، بعضها عن رأيك وبعضها عن تصرفك، وبعدها نضعها أمامك جنبًا إلى جنب.</p></div></div>' +
        '<div class="block"><p>أجب بسرعة وبصدق. لا تفكر في الإجابة المثالية، فالتناقض لا يظهر عند من يحسن الاختيار، بل عند من يجيب كما هو.</p>' +
        '<p style="color:var(--muted);font-size:13.5px">' + (CONTRA.length * 3) + ' سؤالًا موزعة على ' + CONTRA.length + ' محاور: ' + CONTRA.map(function (c) { return c.theme; }).join(' · ') + '</p></div>' +
        '<div class="btn-row" style="margin-top:20px"><button class="btn" data-act="contra-start">ابدأ</button></div>' +
        '</div></section>';
      return h;
    }
    var total = CONTRA.length * 3;
    var idx = cState.answers.length;
    if (idx >= total) return renderContraResult(cState.answers);
    var theme = CONTRA[Math.floor(idx / 3)], q = theme.qs[idx % 3];
    var pct = Math.round((idx / total) * 100);
    var opts = q.o.map(function (t, k) { return '<button class="opt" data-act="contra-answer" data-k="' + k + '"><span class="k">' + (k + 1) + '</span><span>' + esc(t) + '</span></button>'; }).join('');
    return '<section class="view"><div class="wrap"><div class="runner">' +
      '<div class="run-top"><button class="back" data-act="contra-quit">→ خروج</button><span class="run-count">' + (idx + 1) + ' من ' + total + '</span></div>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<div class="q-anim"><div class="q-num">' + esc(theme.theme).toUpperCase() + '</div>' +
      '<h1 class="q-text">' + esc(q.q) + '</h1>' +
      '<p class="q-note">لا يوجد جواب صحيح. يوجد جوابك.</p>' +
      '<div class="opts">' + opts + '</div></div></div></div></section>';
  }
  function renderContraResult(answers) {
    var rows = CONTRA.map(function (c, ti) {
      var v = [answers[ti * 3], answers[ti * 3 + 1], answers[ti * 3 + 2]];
      var claim = v[0], beh = (v[1] + v[2]) / 2, gap = claim - beh;
      var key = gap <= -1 ? 'lowhigh' : gap >= 1 ? 'highlow' : (claim + beh) / 2 >= 1.6 ? 'highhigh' : 'lowlow';
      return { c: c, key: key, gap: gap, v: v };
    });
    var contraCount = rows.filter(function (r) { return r.key === 'lowhigh' || r.key === 'highlow'; }).length;
    var h = '<section class="view"><div class="wrap" style="max-width:720px;padding-top:26px">' +
      '<div class="result-hero"><div class="badge">تحليل التناقض</div><h1>' + (contraCount >= 3 ? 'تناقضك واضح، وأنت تعرف ذلك' : contraCount >= 1 ? 'هناك تناقض، وهو محدود' : 'كلامك وتصرفك يسيران في نفس الاتجاه') + '</h1>' +
      '<div class="score"><span>' + contraCount + ' من ' + CONTRA.length + ' محاور فيها تناقض</span><span>الأقوى: ' + esc(rows.slice().sort(function (a, b) { return Math.abs(b.gap) - Math.abs(a.gap); })[0].c.theme) + '</span></div></div>';
    rows.forEach(function (r) {
      h += '<div class="block"><h3>' + esc(r.c.theme) + '</h3>' +
        '<ul class="evidence">' +
        '<li><b>«' + esc(r.c.qs[0].o[r.v[0]]) + '»</b><small>ما تقوله</small></li>' +
        '<li><b>«' + esc(r.c.qs[1].o[r.v[1]]) + '»</b><small>ما تفعله</small></li>' +
        '<li><b>«' + esc(r.c.qs[2].o[r.v[2]]) + '»</b><small>وما تفعله أيضًا</small></li>' +
        '</ul><p style="margin-top:12px">' + esc(r.c.out[r.key]) + '</p></div>';
    });
    h += '<div class="btn-row" style="margin-top:18px"><button class="btn ghost small" data-act="contra-restart">أعد التحليل</button><a class="btn small" href="#/library">اختر اختبارًا كاملًا</a></div>';
    h += '</div></section>';
    return h;
  }

  /* ================= scenarios ================= */
  function viewScenarios() {
    var h = '<section class="view"><div class="wrap" style="padding-top:26px">' +
      '<div class="sec-head"><div><h2>ماذا ستفعل؟</h2><p class="sub">مواقف واقعية، لا أسئلة نظرية. اختر رد فعلك، واقرأ ما يقوله الاختيار عنك.</p></div></div>' +
      '<div class="grid">' + SCEN.map(function (s) {
        return '<a class="card" href="#/scenario/' + s.id + '"><div class="cat">' + esc(s.tag) + '</div><h3>' + esc(s.title) + '</h3><p>' + esc(s.body.slice(0, 96)) + '…</p><div class="meta"><span>اختر رد فعلك</span></div></a>';
      }).join('') + '</div></div></section>';
    return h;
  }
  function viewScenario(id) {
    var s = null;
    SCEN.forEach(function (x) { if (x.id === id) s = x; });
    if (!s) return '<div class="wrap"><p class="empty">الموقف غير موجود.</p></div>';
    var chosen = (window.__scChoice && window.__scChoice[id]) || null;
    var h = '<section class="view"><div class="wrap"><div class="scenario">' +
      '<div class="s-tag">' + esc(s.tag) + '</div><h1>' + esc(s.title) + '</h1>' +
      '<p class="s-body">' + esc(s.body) + '</p>' +
      '<div class="opts">' + s.choices.map(function (c, k) {
        return '<button class="opt' + (chosen === k ? ' sel' : '') + '" data-act="scenario-choice" data-id="' + s.id + '" data-k="' + k + '"><span class="k">' + (k + 1) + '</span><span>' + esc(c.t) + '</span></button>';
      }).join('') + '</div>';
    if (chosen !== null && s.choices[chosen]) {
      h += '<div class="choice-out"><h4>ما يقوله اختيارك</h4><p>' + esc(s.choices[chosen].a) + '</p></div>';
    }
    var idx = SCEN.indexOf(s), next = SCEN[(idx + 1) % SCEN.length];
    h += '<div class="btn-row" style="margin-top:22px"><a class="btn ghost small" href="#/scenario/' + next.id + '">الموقف التالي</a><a class="btn ghost small" href="#/scenarios">كل المواقف</a></div>';
    h += '</div></div></section>';
    return h;
  }

  /* ================= daily ================= */
  function viewDaily() {
    var key = todayKey();
    var qIdx = hashStr(key) % DAILY.length;
    var q = DAILY[qIdx];
    var store = read(K.daily, { answers: {}, days: 0 });
    var mine = store.answers[key];
    var answeredCount = Object.keys(store.answers).length;
    var h = '<section class="view"><div class="wrap" style="max-width:680px;padding-top:26px">' +
      '<div class="sec-head"><div><h2>تحدي المواجهة</h2><p class="sub">سؤال واحد كل يوم. لا نتيجة كاملة، فقط لحظة تفكير.</p></div></div>' +
      '<div class="block"><h3>' + esc(key) + '</h3><p class="daily-q">' + esc(q.q) + '</p>' +
      '<div class="opts">' + q.o.map(function (t, k) {
        return '<button class="opt' + (mine === k ? ' sel' : '') + '" data-act="daily-answer" data-k="' + k + '"><span class="k">' + (k + 1) + '</span><span>' + esc(t) + '</span></button>';
      }).join('') + '</div>';
    if (typeof mine === 'number') {
      h += '<p class="q-note" style="margin:16px 0 0;color:var(--gold)">إجابتك محفوظة على هذا الجهاز. عُد غدًا لسؤال جديد.</p>';
    }
    h += '</div>';
    h += '<div class="block"><h3>إحصائياتك</h3>' +
      '<div class="stat-row"><div class="stat"><b>' + answeredCount + '</b><small>سؤالًا أجبتها</small></div>' +
      '<div class="stat"><b>' + (store.streak || 0) + '</b><small>أيام متتابعة</small></div></div>' +
      '<p class="q-note" style="margin-top:14px">هذه إحصائياتك أنت على هذا الجهاز: الموقع لا يجمع بيانات المشاركين على سيرفر ولا يرسل إجاباتك إلى أي مكان. لمقارنة نفسك بأصدقائك، أرسل لهم السؤال.</p>' +
      '<div class="share-actions" style="justify-content:flex-start"><a class="btn ghost small" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent('سؤال اليوم على «أنت تحت المجهر»: ' + q.q + '\n' + siteUrl() + '/#/daily') + '">أرسل السؤال لصديق</a></div></div>';
    if (answeredCount) {
      h += '<div class="block"><h3>إجاباتك السابقة</h3><div class="dist">' + Object.keys(store.answers).sort().reverse().slice(0, 12).map(function (d) {
        var qi = hashStr(d) % DAILY.length, oi = store.answers[d];
        return '<div class="row"><div class="lbl"><span>' + esc(d) + '</span><span>' + esc(DAILY[qi].o[oi] || '') + '</span></div></div>';
      }).join('') + '</div></div>';
    }
    h += '</div></section>';
    return h;
  }

  /* ================= mine ================= */
  function viewMine() {
    var results = read(K.res, []).slice().reverse();
    var h = '<section class="view"><div class="wrap" style="max-width:720px;padding-top:26px">' +
      '<div class="sec-head"><div><h2>نتائجي</h2><p class="sub">كل ما حفظته يبقى على هذا الجهاز وحده، بلا حساب ولا اسم.</p></div></div>';
    if (!results.length) {
      h += '<div class="empty">لا توجد نتائج بعد. <a href="#/library" style="color:var(--gold)">اختر اختبارًا</a> وابدأ.</div>';
    } else {
      h += '<div class="grid">' + results.map(function (r) {
        var t = testById(r.id);
        if (!t) return '';
        return '<a class="card" href="#/result/' + r.id + '"><div class="cat">' + esc(catName(t.cat)) + ' · ' + fmtDate(r.at) + '</div><h3>' + esc(r.title) + '</h3><p>' + esc(t.title) + '</p><div class="meta"><span>اعرض التحليل</span></div></a>';
      }).join('') + '</div>';
      h += '<div class="btn-row" style="margin-top:22px"><button class="btn quiet small" data-act="clear-all">حذف كل النتائج من هذا الجهاز</button></div>';
    }
    h += '</div></section>';
    return h;
  }

  /* ================= router ================= */
  function parseHash() {
    var h = (location.hash || '#/').replace(/^#/, '');
    var parts = h.split('/').filter(Boolean);
    return { path: parts[0] || '', arg: parts[1] || '' };
  }
  function render() {
    var r = parseHash(), html = '', navKey = r.path;
    if (r.path === '' || r.path === 'home') html = viewHome();
    else if (r.path === 'library') html = viewLibrary();
    else if (r.path === 'test') html = viewTest(r.arg);
    else if (r.path === 'result') html = viewResult(r.arg);
    else if (r.path === 'contradiction') html = viewContra();
    else if (r.path === 'scenarios') html = viewScenarios();
    else if (r.path === 'scenario') { html = viewScenario(r.arg); navKey = 'scenarios'; }
    else if (r.path === 'daily') html = viewDaily();
    else if (r.path === 'mine') html = viewMine();
    else html = viewHome();
    if (html === '') return;
    app.innerHTML = html;
    document.querySelectorAll('.head-nav a').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-nav') === navKey);
    });
    if (r.path === 'result') wireShareLinks();
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'filter') { filterCat = el.getAttribute('data-cat'); render(); }
    else if (act === 'answer') { answer(parseInt(el.getAttribute('data-k'), 10)); }
    else if (act === 'quit') { run = null; try { localStorage.removeItem(K.prog); } catch (err) {} location.hash = '#/library'; }
    else if (act === 'share-download') shareDownload();
    else if (act === 'share-native') shareNative();
    else if (act === 'share-copy') shareCopy();
    else if (act === 'contra-start') { cState = { answers: [] }; render(); }
    else if (act === 'contra-answer') {
      cState.answers.push(parseInt(el.getAttribute('data-k'), 10));
      if (cState.answers.length >= CONTRA.length * 3) {
        write(K.contra, { answers: cState.answers, at: Date.now() });
      }
      render();
    }
    else if (act === 'contra-quit') { cState = null; location.hash = '#/'; }
    else if (act === 'contra-restart') { cState = null; try { localStorage.removeItem(K.contra); } catch (err) {} render(); }
    else if (act === 'scenario-choice') {
      window.__scChoice = window.__scChoice || {};
      window.__scChoice[el.getAttribute('data-id')] = parseInt(el.getAttribute('data-k'), 10);
      render();
    }
    else if (act === 'daily-answer') {
      var k = parseInt(el.getAttribute('data-k'), 10), key = todayKey();
      var store = read(K.daily, { answers: {}, streak: 0, last: '' });
      store.answers[key] = k;
      var y = new Date(Date.now() - 864e5);
      var yk = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
      if (store.last !== key) {
        store.streak = store.last === yk ? (store.streak || 0) + 1 : 1;
        store.last = key;
      }
      write(K.daily, store);
      render();
    }
    else if (act === 'clear-all') {
      write(K.res, []);
      try { localStorage.removeItem(K.contra); } catch (err) {}
      render(); toast('تم حذف النتائج');
    }
  });

  document.getElementById('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'night' ? 'day' : 'night';
    applyTheme(cur); write(K.theme, cur);
    if (pendingShare) drawShare(pendingShare.a, pendingShare.t);
  });

  window.addEventListener('hashchange', render);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (pendingShare) drawShare(pendingShare.a, pendingShare.t); });
  }
  render();
})();
