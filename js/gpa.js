/* GPA calculator. Courses, hours and semesters come from data/courses.json, so the weights here
   always equal the ones on the home and course pages. Grades, and exact marks where a student knows them,
   stay on this device (localStorage). */
(function () {
  'use strict';
  var N = window.NDU, el0 = N.el, ar = N.LANG === 'ar', fmt = N.fmt, pct = N.pct2, r2 = N.r2;
  N.header('gpa');

  /* ── Grade scale: الخطة الأكاديمية للدورة (٥٣)، سلّم التقديرات. ex = the lower bound is not included («أكثر من»). ── */
  var GRADES = [
    { k: 'A+', l: 'أ', m: '+', en: 'A+', d: 'ممتاز مرتفع', dEn: 'Excellent, high', lo: 96, hi: 100, ex: true },
    { k: 'A', l: 'أ', m: '', en: 'A', d: 'ممتاز', dEn: 'Excellent', lo: 93, hi: 96, ex: true },
    { k: 'A-', l: 'أ', m: '−', en: 'A−', d: 'ممتاز منخفض', dEn: 'Excellent, low', lo: 90, hi: 93, ex: false },
    { k: 'B+', l: 'ب', m: '+', en: 'B+', d: 'جيد جدًا مرتفع', dEn: 'Very good, high', lo: 86, hi: 89.99, ex: true },
    { k: 'B', l: 'ب', m: '', en: 'B', d: 'جيد جدًا', dEn: 'Very good', lo: 83, hi: 86, ex: true },
    { k: 'B-', l: 'ب', m: '−', en: 'B−', d: 'جيد جدًا منخفض', dEn: 'Very good, low', lo: 80, hi: 83, ex: false },
    { k: 'C+', l: 'ج', m: '+', en: 'C+', d: 'جيد مرتفع', dEn: 'Good, high', lo: 76, hi: 79.99, ex: true },
    { k: 'C', l: 'ج', m: '', en: 'C', d: 'جيد', dEn: 'Good', lo: 73, hi: 76, ex: true },
    { k: 'C-', l: 'ج', m: '−', en: 'C−', d: 'جيد منخفض', dEn: 'Good, low', lo: 70, hi: 73, ex: false },
    { k: 'D', l: 'د', m: '', en: 'D', d: 'مقبول', dEn: 'Pass', lo: 65, hi: 69.99, ex: false, st: 'warn' },
    { k: 'F', l: 'هـ', m: '', en: 'F', d: 'راسب', dEn: 'Fail', lo: 0, hi: 64.99, ex: false, st: 'crit' }
  ];
  var G = {};
  GRADES.forEach(function (g) { G[g.k] = g; });
  var KEY = 'ndu53-gpa-v1'; // same key as the first version, so grades entered before are kept
  var MKEY = 'ndu53-gpa-marks-v1'; // exact marks, kept apart so the grades key keeps its first shape
  function inGrade(g, m) { return typeof m === 'number' && isFinite(m) && (g.ex ? m > g.lo : m >= g.lo) && m <= g.hi; }
  // whole marks that fall inside a grade, highest first: A+ → 100, 99, 98, 97
  function markOptions(g) { var out = []; for (var n = Math.floor(g.hi); n >= Math.ceil(g.lo); n--) if (inGrade(g, n)) out.push(n); return out; }

  /* ── Words ── */
  var T = ar ? {
    title: 'حاسبة المعدل الأكاديمي', alt: 'GPA Calculator', crumb: 'حاسبة المعدل', pill: 'الدورة (٥٣)',
    lede: function (total) { return ['اختر تقديرك في كل مقرر صدرت نتيجته، فتظهر نتيجتك ورسومها فوراً. يُرجَّح كل مقرر ', ['b', 'بساعاته الأكاديمية من أصل ' + fmt(total) + ' ساعة'], '، ولأن النتيجة تُعلن بالتقدير لا بالدرجة، يُعرض المعدل ', ['b', 'مدىً'], ' بين أدنى الدرجات التي يحتملها كل تقدير وأعلاها، ومعه قيمته عند المنتصف. وإذا كنت تعرف ', ['b', 'درجتك'], ' في مقرر، اخترها تحت التقدير فتُحسب بدل المدى.']; },
    perHour: function (p) { return 'الساعة الواحدة ' + p + ' من المعدل العام'; },
    courses: 'مقررات البرنامج', results: 'نتيجتك', reset: 'مسح التقديرات', armed: 'اضغط مرة أخرى للمسح',
    emptyK: 'لم تُدخل تقديراً بعد', emptyT: 'اختر تقديرك في أول مقرر صدرت نتيجته، ويظهر معدلك هنا.',
    now: 'معدلك التقديري الحالي', nowExact: 'معدلك الحالي', final: 'نتيجتك النهائية في البرنامج', all: 'جميع المقررات',
    exactAll: 'محسوب من درجاتك الفعلية في المقررات', markFace: 'الدرجة', markNone: '— الدرجة —',
    markFor: function (n) { return 'درجتك في مقرر ' + n + '، اختيارية'; }, yourMark: function (m) { return 'درجتك ' + m; },
    liveExact: function (m, g) { return 'معدلك ' + m + '، التقدير ' + g; },
    nOf: function (n, m) { return fmt(n) + ' من ' + N.t('courses')(m); },
    rangeL: 'المدى المحتمل', over: 'أكثر من ', from: 'من ', to: ' إلى ',
    span: function (a, b, c) { return 'يقع تقديرك بين «' + a + '» و«' + b + '» بحسب درجاتك الفعلية، والمنتصف في «' + c + '».'; },
    k1: 'الساعات المرصودة', k2: 'نقاطك من ١٠٠', k3: 'المتبقي من النتيجة',
    k1v: function (h, t) { return fmt(h) + ' من ' + fmt(t); }, ofFinal: ' من النتيجة النهائية',
    k2s: function (p) { return 'من ' + p + ' ممكنة حتى الآن'; }, allDone: 'اكتملت المقررات',
    mapT: 'خريطة الساعات الأكاديمية', mapP: function (p) { return 'كل مربع ساعة أكاديمية واحدة، أي ' + p + ' من النتيجة النهائية.'; },
    lgSet: 'رُصد تقديره', lgNot: 'لم يُرصد بعد', lgWarn: 'د · إنذار', lgCrit: 'هـ · راسب',
    rangeT: 'تقديراتك في المقررات', rangeP: 'الخط نطاق الدرجات الذي يحتمله التقدير، والنقطة منتصفه، أو درجتك إذا اخترتها.',
    avg: 'المعدل المرجّح', avgTip: 'المعدل المرجّح بالساعات الأكاديمية', rangeW: 'المدى ',
    warn: 'إنذار', crit: 'راسب', warnNote: ' · يُعطى إنذار',
    weight: function (p) { return 'وزنه ' + p; }, adds: function (v) { return ' · يسهم بنحو ' + v + ' من ١٠٠'; },
    pick: 'اختر', none: 'لم تصدر نتيجته بعد', gradeFor: function (n) { return 'تقدير مقرر ' + n; },
    grade: 'التقدير ', notYet: 'لم يُرصد بعد', sep: '، ',
    methodT: 'طريقة الحساب وسلّم التقديرات',
    method: function (o) { return [
      [['b', 'وزن المقرر'], ' = ساعاته الأكاديمية ÷ ' + fmt(o.total) + ' × ١٠٠. فالساعة الواحدة تساوي ' + o.perHour + ' من النتيجة النهائية، ومقرر ' + o.heavy + ' وحده (' + N.t('hours')(o.heavyH) + ') يساوي ' + o.heavyP + '.'],
      [['b', 'المعدل'], ' = مجموع (درجة المقرر × ساعاته) ÷ مجموع ساعات المقررات المرصودة. ولأن كل تقدير يقابله نطاق من الدرجات، يُحسب المعدل بأدنى درجة في نطاق كل تقدير ثم بأعلاها، ويُعرض بينهما المعدل بمنتصف كل نطاق.'],
      [['b', 'درجتك الفعلية'], ': إذا اخترت درجتك في مقرر تُحسب كما هي بدل نطاق التقدير، فيضيق المدى، ويصير المعدل رقماً واحداً إذا اخترت الدرجة في كل المقررات المرصودة.'],
      [['b', 'نقاطك من ١٠٠'], ' = مجموع (درجة المقرر × ساعاته) ÷ ' + fmt(o.total) + '، أي ما حصّلته فعلاً من النتيجة النهائية حتى الآن.'],
      ['سلّم التقديرات كما ورد في الخطة الأكاديمية:']
    ]; },
    th: ['التقدير', 'الوصف', 'من', 'إلى'],
    note: ['البيانات من الخطة الأكاديمية لبرنامج ماجستير العلوم العسكرية للدورة (٥٣). الحاسبة تقديرية، والنتيجة المعتمدة ما تُصدره الكلية.', 'لا تُرسل الحاسبة تقديراتك إلى أي جهة، وما تختاره يبقى على جهازك.'],
    dock: 'عرض النتيجة', done: 'اكتمل',
    live: function (m, rng, g) { return 'معدلك التقديري ' + m + '، والمدى ' + rng + '، التقدير ' + g; },
    zones: ['هـ', 'د', 'ج', 'ب', 'أ']
  } : {
    title: 'GPA Calculator', alt: 'حاسبة المعدل الأكاديمي', crumb: 'GPA calculator', pill: 'Course 53',
    lede: function (total) { return ['Pick your grade in each course whose result is out, and your result and charts appear at once. Each course is ', ['b', 'weighted by its academic hours out of ' + total], '. Results are announced as letter grades, not marks, so the GPA is shown as a ', ['b', 'range'], ' between the lowest and highest marks each grade allows, with its midpoint. If you know your ', ['b', 'exact mark'], ' in a course, pick it under the grade and it is used instead of the range.']; },
    perHour: function (p) { return 'One hour = ' + p + ' of the overall GPA'; },
    courses: 'Program courses', results: 'Your result', reset: 'Clear grades', armed: 'Tap again to clear',
    emptyK: 'No grades entered yet', emptyT: 'Pick your grade in the first course whose result is out, and your GPA appears here.',
    now: 'Your current estimated GPA', nowExact: 'Your current GPA', final: 'Your final program result', all: 'All courses',
    exactAll: 'Worked out from your actual marks', markFace: 'Mark', markNone: '— Mark —',
    markFor: function (n) { return 'Your mark in ' + n + ', optional'; }, yourMark: function (m) { return 'your mark ' + m; },
    liveExact: function (m, g) { return 'Your GPA is ' + m + ', grade ' + g; },
    nOf: function (n, m) { return n + ' of ' + m + ' courses'; },
    rangeL: 'Possible range', over: 'over ', from: '', to: ' to ',
    span: function (a, b, c) { return 'Depending on your actual marks, your grade falls between ' + a + ' and ' + b + '; the midpoint is ' + c + '.'; },
    k1: 'Hours graded', k2: 'Your points out of 100', k3: 'Still to come',
    k1v: function (h, t) { return h + ' of ' + t; }, ofFinal: ' of the final result',
    k2s: function (p) { return 'of ' + p + ' possible so far'; }, allDone: 'All courses done',
    mapT: 'Academic hours map', mapP: function (p) { return 'Each square is one academic hour, i.e. ' + p + ' of the final result.'; },
    lgSet: 'Graded', lgNot: 'Not graded yet', lgWarn: 'D · warning', lgCrit: 'F · fail',
    rangeT: 'Your course grades', rangeP: 'Each line is the range of marks a grade allows; the dot is its midpoint, or your mark if you picked it.',
    avg: 'Weighted GPA', avgTip: 'GPA weighted by academic hours', rangeW: 'Range ',
    warn: 'warning', crit: 'fail', warnNote: ' · a warning is issued',
    weight: function (p) { return 'weight ' + p; }, adds: function (v) { return ' · adds about ' + v + ' of 100'; },
    pick: 'Pick', none: 'Result not out yet', gradeFor: function (n) { return 'Grade for ' + n; },
    grade: 'grade ', notYet: 'not graded yet', sep: ', ',
    methodT: 'How it is calculated, and the grade scale',
    method: function (o) { return [
      [['b', 'Course weight'], ' = its academic hours ÷ ' + o.total + ' × 100. One hour is ' + o.perHour + ' of the final result, and ' + o.heavy + ' alone (' + N.t('hours')(o.heavyH) + ') is ' + o.heavyP + '.'],
      [['b', 'GPA'], ' = sum of (course mark × its hours) ÷ total hours of the graded courses. Each grade covers a range of marks, so the GPA is worked out with the lowest mark of every grade, then the highest, and the GPA at the midpoints is shown between them.'],
      [['b', 'Your exact mark'], ': if you pick your mark in a course, it is used as it is instead of the grade\'s range. The range narrows, and becomes a single figure once every graded course has a mark.'],
      [['b', 'Your points out of 100'], ' = sum of (course mark × its hours) ÷ ' + o.total + ': what you have actually earned of the final result so far.'],
      ['The grade scale as set out in the academic plan:']
    ]; },
    th: ['Grade', 'Description', 'From', 'To'],
    note: ['Data from the Course 53 academic plan of the Master of Military Sciences. The calculator gives an estimate; the official result is the one the college issues.', 'The calculator sends your grades nowhere; what you pick stays on your device.'],
    dock: 'See result', done: 'Done',
    live: function (m, rng, g) { return 'Your estimated GPA is ' + m + ', range ' + rng + ', grade ' + g; },
    zones: ['F', 'D', 'C', 'B', 'A']
  };

  /* ── Formatting (the site's own digits and separators) ── */
  function f2(x) { return fmt(r2(x).toFixed(2)); }
  function num(x) { return fmt(String(r2(x))); }
  function L(g) { return ar ? g.l + g.m : g.en; }
  function D(g) { return ar ? g.d : g.dEn; }
  function rangeWords(g) { return (g.ex ? T.over : T.from) + num(g.lo) + T.to + num(g.hi); }
  function rangeShort(g) { return num(g.lo) + '–' + num(g.hi); }
  function letterNode(g, cls) {
    var s = el0('span', { class: cls || null });
    if (ar) { s.appendChild(el0('span', { class: 'ltr', text: g.l })); if (g.m) s.appendChild(el0('span', { class: 'mod', text: g.m })); }
    else { s.appendChild(el0('span', { class: 'ltr', text: g.en.charAt(0) })); if (g.en.length > 1) s.appendChild(el0('span', { class: 'mod', text: g.en.slice(1) })); }
    return s;
  }
  // [text | ['b', text]] → nodes
  function rich(parts) { return parts.map(function (p) { return typeof p === 'string' ? document.createTextNode(p) : el0(p[0], { text: p[1] }); }); }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { return el0(tag, { class: cls || null, text: text == null ? null : text }); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function chev() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 12 12'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', 'M2.5 4.5 6 8l3.5-3.5'); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.8'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.appendChild(p);
    return s;
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bump(node) { if (reduced) return; node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump'); }

  document.title = (ar ? 'حاسبة المعدل' : 'GPA Calculator') + (ar ? ' — مكتبة المقررات' : ' — Course Library');
  $('loading').textContent = N.t('loading');

  N.courses().then(function (data) { start(data); }).catch(function () { $('loading').textContent = N.t('loadErr'); });

  function start(data) {
    var TOTAL = data.totalHours;
    var COURSES = data.courses.map(function (c) { return { id: c.id, n: ar ? c.ar : c.en, h: c.h, s: c.s, note: c.note ? (ar ? c.note.ar : c.note.en) : '' }; });
    var SEMS = data.semesters.map(function (s) { return { s: s.s, t: ar ? s.ar : s.en }; });
    if (COURSES.reduce(function (a, c) { return a + c.h; }, 0) !== TOTAL) throw new Error('hours do not sum to totalHours');
    function weight(c) { return c.h / TOTAL * 100; }
    var perHour = pct(100 / TOTAL);
    var heavy = COURSES.slice().sort(function (a, b) { return b.h - a.h; })[0];

    /* ── page hero, in the same pattern as the course page ── */
    var ph = $('phero');
    ph.appendChild(el0('nav', { class: 'crumbs', 'aria-label': ar ? 'مسار التصفح' : 'Breadcrumb' }, [
      el0('a', { href: 'index.html', text: N.t('home') }), el0('span', { 'aria-hidden': 'true', text: '›' }),
      el0('span', { 'aria-current': 'page', style: 'color:#fff', text: T.crumb })
    ]));
    ph.appendChild(el0('div', { class: 'eyebrow' }, [el0('span', { class: 'pill-mint', text: T.pill }), el0('span', { class: 'code', text: N.t('program') })]));
    ph.appendChild(el0('h1', { class: 'h-font', text: T.title }));
    ph.appendChild(ar ? el0('p', { class: 'alt', lang: 'en', text: T.alt }) : el0('p', { class: 'alt ar', lang: 'ar', dir: 'rtl', style: 'text-align:left', text: T.alt }));
    ph.appendChild(el0('p', { class: 'lead' }, rich(T.lede(TOTAL))));
    ph.appendChild(el0('ul', { class: 'chips' }, [
      el0('li', { text: N.t('courses')(COURSES.length) }),
      el0('li', { text: N.t('hoursAcad')(TOTAL) }),
      el0('li', { text: T.perHour(perHour) })
    ]));

    /* ── static text ── */
    $('h-courses').textContent = T.courses;
    $('coursesSub').textContent = N.t('courses')(COURSES.length) + ' · ' + N.t('hoursAcad')(TOTAL);
    $('h-results').textContent = T.results;
    $('emptyK').textContent = T.emptyK; $('emptyT').textContent = T.emptyT;
    document.querySelector('.medal.ghost .medal-l').textContent = ar ? '؟' : '?';
    $('heroRangeL').textContent = T.rangeL;
    $('k1l').textContent = T.k1; $('k2l').textContent = T.k2; $('k3l').textContent = T.k3;
    $('mapT').textContent = T.mapT; $('mapP').textContent = T.mapP(perHour);
    $('lgSet').textContent = T.lgSet; $('lgNot').textContent = T.lgNot; $('lgWarnT').textContent = T.lgWarn; $('lgCritT').textContent = T.lgCrit;
    $('rangeT').textContent = T.rangeT; $('rangeP').textContent = T.rangeP;
    $('methodT').textContent = T.methodT;
    var mb = $('methodB'), tw = mb.firstChild;
    T.method({ total: TOTAL, perHour: perHour, heavy: heavy.n, heavyH: heavy.h, heavyP: pct(weight(heavy)) }).forEach(function (p) { mb.insertBefore(el0('p', null, rich(p)), tw); });
    T.th.forEach(function (h) { $('scaleHead').appendChild(el0('th', { scope: 'col', text: h })); });
    var gn = $('gnote'); T.note.forEach(function (p) { gn.appendChild(el0('p', { text: p })); }); gn.hidden = false;
    $('dockBtn').textContent = T.dock;

    /* ── state ── */
    function load() {
      var o = {};
      try {
        var p = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (p && typeof p === 'object') COURSES.forEach(function (c) { if (G[p[c.id]]) o[c.id] = p[c.id]; });
      } catch (e) { /* storage unavailable */ }
      return o;
    }
    function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
    var sel = load();
    function loadMarks() {
      var o = {};
      try {
        var p = JSON.parse(localStorage.getItem(MKEY) || 'null');
        if (p && typeof p === 'object') COURSES.forEach(function (c) { var g = G[sel[c.id]]; if (g && inGrade(g, p[c.id])) o[c.id] = p[c.id]; });
      } catch (e) { /* storage unavailable */ }
      return o;
    }
    function saveMarks(o) { try { localStorage.setItem(MKEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }
    var marks = loadMarks();

    /* ── calculation (unchanged from the first version) ── */
    function classify(v) {
      if (v > 96) return G['A+']; if (v > 93) return G['A']; if (v >= 90) return G['A-'];
      if (v > 86) return G['B+']; if (v > 83) return G['B']; if (v >= 80) return G['B-'];
      if (v > 76) return G['C+']; if (v > 73) return G['C']; if (v >= 70) return G['C-'];
      if (v >= 65) return G['D'];
      return G['F'];
    }
    function compute(sel, mk) {
      mk = mk || {};
      var H = 0, sLo = 0, sHi = 0, sMid = 0, ex = false, items = [];
      COURSES.forEach(function (c) {
        var g = G[sel[c.id]];
        if (!g) return;
        // a known mark replaces the grade's range for that course
        var exact = inGrade(g, mk[c.id]), m = mk[c.id];
        var lo = exact ? m : g.lo, hi = exact ? m : g.hi, mid = exact ? m : (g.lo + g.hi) / 2;
        H += c.h; sLo += c.h * lo; sHi += c.h * hi; sMid += c.h * mid;
        if (g.ex && !exact) ex = true;
        items.push({ c: c, g: g, lo: lo, hi: hi, mid: mid, exact: exact });
      });
      if (!H) return null;
      var lo = sLo / H, hi = sHi / H, mid = sMid / H;
      return {
        H: H, n: items.length, items: items, ex: ex, lo: lo, hi: hi, mid: mid,
        exactAll: items.every(function (it) { return it.exact; }),
        // if any lower bound is excluded, the GPA is strictly above the computed minimum
        gLo: classify(r2(lo) + (ex ? 0.001 : 0)), gHi: classify(r2(hi)), gMid: classify(r2(mid)),
        pLo: sLo / TOTAL, pHi: sHi / TOTAL, pMid: sMid / TOTAL,
        possible: H / TOTAL * 100, remH: TOTAL - H, remPct: (TOTAL - H) / TOTAL * 100
      };
    }

    /* ── tooltip ── */
    var tip = $('tip');
    function showTip(anchor, lines) {
      clear(tip);
      lines.forEach(function (t, i) { tip.appendChild(el(i === 0 ? 'b' : 'span', null, t)); });
      tip.hidden = false;
      var r = anchor.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      var x = Math.max(8, Math.min(vw - tip.offsetWidth - 8, r.left + r.width / 2 - tip.offsetWidth / 2));
      var y = r.top - tip.offsetHeight - 8;
      if (y < 8) y = r.bottom + 8;
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    }
    function hideTip() { tip.hidden = true; }
    function bindTip(node, getLines) {
      node.setAttribute('data-tip', '');
      node.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showTip(node, getLines()); });
      node.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hideTip(); });
      node.addEventListener('focus', function () { showTip(node, getLines()); });
      node.addEventListener('blur', hideTip);
      node.addEventListener('click', function () { showTip(node, getLines()); });
    }
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('pointerdown', function (e) { if (!(e.target.closest && e.target.closest('[data-tip]'))) hideTip(); });

    /* ── courses ── */
    var groupsEl = $('groups');
    SEMS.forEach(function (S) {
      S.list = COURSES.filter(function (c) { return c.s === S.s; });
      S.h = S.list.reduce(function (a, c) { return a + c.h; }, 0);
      var grp = el0('section', { class: 'card grp', 'aria-labelledby': 'gh' + S.s });
      var head = el('div', 'grp-h'), ht = el('div');
      ht.appendChild(el0('h3', { class: 'h-font grp-t', id: 'gh' + S.s, text: S.t }));
      ht.appendChild(el('div', 'grp-m', N.semMeta(S.list.length, S.h, TOTAL)));
      S.chip = el('span', 'chip'); S.chip.hidden = true;
      head.appendChild(ht); head.appendChild(S.chip);
      grp.appendChild(head);
      S.list.forEach(function (c) { grp.appendChild(buildRow(c)); });
      groupsEl.appendChild(grp);
    });
    function buildRow(c) {
      var row = el('div', 'row'); row.id = 'row-' + c.id;
      var main = el('div', 'row-main');
      main.appendChild(el('div', 'row-name', c.n));
      main.appendChild(el('div', 'row-meta', N.courseMeta(c.h, TOTAL)));
      if (c.note) main.appendChild(el('div', 'row-note', c.note));
      var gd = el('div', 'row-g'); gd.hidden = true; main.appendChild(gd);
      var pick = el('div', 'pick');
      var face = el0('span', { class: 'pick-face', 'aria-hidden': 'true' });
      var s = el0('select', { id: 'g-' + c.id, name: c.id, 'aria-label': T.gradeFor(c.n) });
      var o0 = el0('option', { value: '', text: T.none }); s.appendChild(o0);
      GRADES.forEach(function (g) {
        s.appendChild(el0('option', { value: g.k, text: ar ? L(g) + ' (' + g.en + '‎) — ' + g.d : g.en + ' — ' + g.dEn }));
      });
      s.value = sel[c.id] || '';
      s.addEventListener('change', function () {
        if (s.value && G[s.value]) sel[c.id] = s.value; else delete sel[c.id];
        var g = G[sel[c.id]];
        if (!g || !inGrade(g, marks[c.id])) delete marks[c.id]; // a mark from another grade no longer fits
        update(true);
      });
      pick.appendChild(face); pick.appendChild(s);
      // second picker: the exact mark, shown once a grade is chosen
      var mpick = el('div', 'pick mpick'); mpick.hidden = true;
      var mface = el0('span', { class: 'pick-face', 'aria-hidden': 'true' });
      var ms = el0('select', { id: 'm-' + c.id, name: 'm-' + c.id, 'aria-label': T.markFor(c.n) });
      ms.addEventListener('change', function () {
        var v = ms.value === '' ? null : +ms.value, g = G[sel[c.id]];
        if (g && inGrade(g, v)) marks[c.id] = v; else delete marks[c.id];
        update(true);
      });
      mpick.appendChild(mface); mpick.appendChild(ms);
      var picks = el('div', 'picks');
      picks.appendChild(pick); picks.appendChild(mpick);
      row.appendChild(main); row.appendChild(picks);
      c.$ = { row: row, gd: gd, pick: pick, face: face, s: s, mpick: mpick, mface: mface, ms: ms, mFor: '' };
      return row;
    }
    function paintRow(c) {
      var g = G[sel[c.id]], q = c.$;
      q.pick.className = 'pick' + (g ? ' set' + (g.st ? ' ' + g.st : '') : '');
      clear(q.face);
      q.face.appendChild(g ? letterNode(g, 'lm') : el('span', null, T.pick));
      q.face.appendChild(chev());
      q.row.classList.toggle('is-set', !!g);
      var m = g && inGrade(g, marks[c.id]) ? marks[c.id] : null;
      q.gd.hidden = !g;
      if (g) q.gd.textContent = D(g) + ' · ' + (m != null ? T.yourMark(num(m)) : rangeWords(g)) + (g.st ? T.warnNote : '');
      if (q.s.value !== (sel[c.id] || '')) q.s.value = sel[c.id] || '';
      // mark picker: rebuilt only when the grade changes
      q.mpick.hidden = !g;
      if (g && q.mFor !== g.k) {
        clear(q.ms);
        q.ms.appendChild(el0('option', { value: '', text: T.markNone }));
        markOptions(g).forEach(function (n) { q.ms.appendChild(el0('option', { value: String(n), text: fmt(n) })); });
        q.mFor = g.k;
      }
      if (!g) q.mFor = '';
      q.ms.value = m != null ? String(m) : '';
      q.mpick.className = 'pick mpick' + (m != null ? ' set' : '');
      clear(q.mface);
      q.mface.appendChild(el('span', null, m != null ? fmt(m) : T.markFace));
      q.mface.appendChild(chev());
    }

    /* ── hour map ── */
    var hmap = $('hmap');
    // the widest row sets the square size: cells plus the 2px gaps inside a course and 6px between courses
    var widest = SEMS.reduce(function (w, S) {
      var gaps = (S.h - S.list.length) * 2 + (S.list.length - 1) * 6;
      return (S.h > w.n || (S.h === w.n && gaps > w.g)) ? { n: S.h, g: gaps } : w;
    }, { n: 1, g: 0 });
    hmap.style.setProperty('--hn', widest.n);
    hmap.style.setProperty('--hg', widest.g + 'px');
    SEMS.forEach(function (S) {
      var row = el('div', 'hrow');
      var lab = el('div', 'hrow-l');
      lab.appendChild(el('b', null, S.t));
      lab.appendChild(el('span', null, N.t('hours')(S.h) + ' · ' + pct(S.h / TOTAL * 100)));
      row.appendChild(lab);
      var cells = el('div', 'hcells');
      S.list.forEach(function (c) {
        var b = el0('span', { class: 'hblk', tabindex: '0', role: 'img' });
        for (var i = 0; i < c.h; i++) b.appendChild(el('i'));
        bindTip(b, function () {
          var g = G[sel[c.id]], m = g && inGrade(g, marks[c.id]) ? marks[c.id] : null;
          return [g ? L(g) + ' · ' + D(g) + (m != null ? ' · ' + num(m) : '') : T.lgNot, c.n, N.courseMeta(c.h, TOTAL)];
        });
        c.$blk = b; cells.appendChild(b);
      });
      row.appendChild(cells);
      hmap.appendChild(row);
    });
    var cqOK = !!(window.CSS && CSS.supports && CSS.supports('width', '1cqw'));
    function sizeMap() {
      if (cqOK) return; // older browsers only; modern ones size the squares with container units
      var w = hmap.clientWidth;
      if (w) hmap.style.setProperty('--cw', Math.max(8, Math.min(Math.floor((w - widest.g) / widest.n * 10) / 10, 34)) + 'px');
    }
    function paintMap() {
      var anyW = false, anyC = false;
      COURSES.forEach(function (c) {
        var g = G[sel[c.id]];
        c.$blk.className = 'hblk' + (g ? ' set' + (g.st ? ' ' + g.st : '') : '');
        c.$blk.setAttribute('aria-label', c.n + T.sep + N.t('hoursAcad')(c.h) + T.sep + (g ? T.grade + L(g) + ' ' + D(g) : T.notYet));
        if (g && g.st === 'warn') anyW = true;
        if (g && g.st === 'crit') anyC = true;
      });
      $('lgWarn').hidden = !anyW; $('lgCrit').hidden = !anyC;
    }

    /* ── range chart: the axis starts at 80, 70 or 60 depending on the lowest grade entered ── */
    var rchart = $('rchart');
    var D0 = 60, D1 = 100;
    var TICKS = { 80: [80, 83, 86, 90, 93, 96, 100], 70: [70, 73, 76, 80, 83, 86, 90, 93, 96, 100], 60: [60, 65, 70, 80, 90, 100] };
    var ZONES = [{ lo: 0, hi: 65, sh: true }, { lo: 65, hi: 70, sh: false }, { lo: 70, hi: 80, sh: true }, { lo: 80, hi: 90, sh: false }, { lo: 90, hi: 100, sh: true }];
    ZONES.forEach(function (z, i) { z.t = T.zones[i]; });
    function pos(v) { return (Math.min(Math.max(v, D0), D1) - D0) / (D1 - D0) * 100; }
    function setDomain(minLo) {
      D0 = minLo >= 80 ? 80 : (minLo >= 70 ? 70 : 60);
      var stops = [];
      ZONES.forEach(function (z) {
        var a = Math.max(z.lo, D0), b = Math.min(z.hi, D1);
        if (b > a) stops.push((z.sh ? 'var(--zone)' : 'var(--zone-2)') + ' ' + pos(a) + '% ' + pos(b) + '%');
      });
      rchart.style.setProperty('--zones', 'linear-gradient(to ' + (ar ? 'left' : 'right') + ',' + stops.join(',') + ')');
    }
    function scaleRow(cls, items) {
      var r = el0('div', { class: 'rscale' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' });
      items.forEach(function (it) { var s = el('span', it.e || null, it.t); s.style.insetInlineStart = it.p + '%'; r.appendChild(s); });
      return r;
    }
    function zoneLabels() {
      var out = [];
      ZONES.forEach(function (z) { var a = Math.max(z.lo, D0), b = Math.min(z.hi, D1); if (b > a) out.push({ t: z.t, p: pos((a + b) / 2) }); });
      return out;
    }
    function tickLabels() {
      var t = TICKS[D0];
      return t.map(function (v, i) { return { t: fmt(v), p: pos(v), e: i === 0 ? 'e-s' : (i === t.length - 1 ? 'e-e' : null) }; });
    }
    function rangeRow(o) {
      var row = el0('div', { class: 'rrow' + (o.cls ? ' ' + o.cls : ''), tabindex: '0', 'aria-label': o.aria });
      var top = el('div', 'rtop');
      top.appendChild(el('span', 'rname', o.name));
      var v = el('span', 'rval');
      if (o.letter) v.appendChild(el('b', null, o.letter));
      v.appendChild(document.createTextNode(o.value));
      top.appendChild(v);
      row.appendChild(top);
      var tr = el0('div', { class: 'rtrack', 'aria-hidden': 'true' });
      var a = pos(o.lo), b = pos(o.hi);
      var dot = el('span', 'rdot'); dot.style.insetInlineStart = 'calc(' + pos(o.mid) + '% - 6px)';
      if (o.hi > o.lo) { // an exact mark is a single point: dot only
        var bar = el('span', 'rbar' + (o.lo < D0 ? ' clip' : ''));
        bar.style.insetInlineStart = a + '%'; bar.style.width = Math.max(b - a, 1) + '%';
        tr.appendChild(bar);
      }
      tr.appendChild(dot);
      row.appendChild(tr);
      bindTip(row, function () { return o.tip; });
      return row;
    }
    function paintRange(R) {
      $('rangeCard').hidden = !R;
      clear(rchart);
      if (!R) return;
      setDomain(Math.min.apply(null, R.items.map(function (it) { return it.lo; })));
      rchart.appendChild(scaleRow('zones', zoneLabels()));
      R.items.forEach(function (it) {
        var c = it.c, g = it.g, what = it.exact ? T.yourMark(num(it.mid)) : rangeWords(g);
        rchart.appendChild(rangeRow({
          name: c.n, letter: L(g), value: (it.exact ? num(it.mid) : rangeShort(g)) + (g.st ? ' · ' + (g.st === 'warn' ? T.warn : T.crit) : ''),
          lo: it.lo, hi: it.hi, mid: it.mid, cls: g.st || '',
          aria: c.n + T.sep + T.grade + L(g) + ' ' + D(g) + T.sep + what + T.sep + T.weight(pct(weight(c))),
          tip: [what, c.n + ' · ' + L(g) + ' ' + D(g), T.weight(pct(weight(c))) + T.adds(f2(c.h * it.mid / TOTAL))]
        }));
      });
      rchart.appendChild(rangeRow({
        name: T.avg, letter: '', value: R.hi > R.lo ? f2(R.lo) + '–' + f2(R.hi) : f2(R.mid), lo: R.lo, hi: R.hi, mid: R.mid, cls: 'avg',
        aria: T.avg + T.sep + rangeText(R) + T.sep + '≈ ' + f2(R.mid),
        tip: ['≈ ' + f2(R.mid), T.avgTip, T.rangeW + f2(R.lo) + '–' + f2(R.hi)]
      }));
      rchart.appendChild(scaleRow('', tickLabels()));
    }
    function rangeText(R) { return (R.ex ? T.over : T.from) + f2(R.lo) + T.to + f2(R.hi); }

    /* ── result card, KPIs, dock ── */
    var lastMedal = '';
    function paintHero(R) {
      $('heroEmpty').hidden = !!R; $('heroFull').hidden = !R; $('kpis').hidden = !R;
      if (!R) { lastMedal = ''; return; }
      var done = R.H === TOTAL;
      $('heroLabel').textContent = done ? T.final : (R.exactAll ? T.nowExact : T.now);
      $('heroChip').textContent = done ? T.all : T.nOf(R.n, COURSES.length);
      $('heroMid').textContent = f2(R.mid);
      // every graded course has its mark: there is no range left to show
      $('heroRangeL').textContent = R.exactAll ? T.exactAll : T.rangeL;
      $('heroRange').textContent = R.exactAll ? '' : rangeText(R);
      var span = $('heroSpan');
      span.hidden = R.gLo.k === R.gHi.k;
      if (!span.hidden) span.textContent = T.span(L(R.gLo), L(R.gHi), L(R.gMid));
      var medal = $('medal');
      clear(medal);
      medal.className = 'medal' + (R.gMid.st ? ' ' + R.gMid.st : '');
      medal.appendChild(letterNode(R.gMid, 'medal-l'));
      medal.appendChild(el('span', 'medal-d', D(R.gMid)));
      medal.setAttribute('role', 'img');
      medal.setAttribute('aria-label', T.grade + L(R.gMid) + ' ' + D(R.gMid));
      if (lastMedal && lastMedal !== R.gMid.k) bump(medal);
      lastMedal = R.gMid.k;
      $('k1v').textContent = T.k1v(R.H, TOTAL);
      $('k1s').textContent = pct(R.possible) + T.ofFinal;
      $('k2v').textContent = f2(R.pMid);
      $('k2s').textContent = T.k2s(f2(R.possible));
      $('k3v').textContent = pct(R.remPct);
      $('k3s').textContent = R.remH ? N.t('hoursAcad')(R.remH) : T.allDone;
    }
    var dock = $('dock'), heroSeen = true, lastR = null;
    function paintDock(R) {
      if (R) {
        var m = $('dockMedal');
        clear(m); m.className = 'dock-medal' + (R.gMid.st ? ' ' + R.gMid.st : '');
        m.appendChild(letterNode(R.gMid));
        $('dockMid').textContent = f2(R.mid);
        $('dockRange').textContent = (R.exactAll ? '' : T.rangeW + f2(R.lo) + '–' + f2(R.hi) + ' · ') + D(R.gMid);
      }
      dock.hidden = !R || heroSeen;
      document.body.classList.toggle('has-dock', !dock.hidden);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { heroSeen = es[0].isIntersecting; paintDock(lastR); }, { threshold: 0.2 }).observe($('rhero'));
    } else heroSeen = false;
    $('dockBtn').addEventListener('click', function () { $('results').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); });

    /* ── clear: two taps, no dialog ── */
    var resetBtn = $('resetBtn'), armTimer = null;
    function disarm() { clearTimeout(armTimer); resetBtn.classList.remove('armed'); resetBtn.textContent = T.reset; }
    disarm();
    resetBtn.addEventListener('click', function () {
      if (resetBtn.classList.contains('armed')) { sel = {}; marks = {}; disarm(); update(true); return; }
      resetBtn.classList.add('armed'); resetBtn.textContent = T.armed;
      armTimer = setTimeout(disarm, 3500);
    });

    /* ── grade scale table ── */
    var tb = document.querySelector('#scaleTbl tbody');
    GRADES.forEach(function (g) {
      var tr = el('tr');
      tr.appendChild(el('td', 'g', L(g)));
      tr.appendChild(el('td', null, D(g) + (g.st ? T.warnNote : '')));
      tr.appendChild(el('td', 'n', (g.ex ? T.over : '') + num(g.lo)));
      tr.appendChild(el('td', 'n', num(g.hi)));
      tb.appendChild(tr);
    });

    /* ── update ── */
    /* ── projection: where the student stands against the "excellent" line (90), and what the courses still to come need ── */
    var GOAL = 90;
    function paintProj(R) {
      var box = $('proj');
      box.hidden = !R; if (!R) return;
      clear(box);
      // Figures follow the plan's scale, which runs to two decimals (89.99 is still B+):
      // the GPA is shown rounded to 2 decimals, the same value its letter comes from,
      // and what you need is rounded UP, so reaching the figure shown is always enough.
      var e = el0, nf = num, up = function (x) { return Math.ceil(x * 100 - 1e-6) / 100; };
      var dn = function (x) { return Math.floor(x * 100 + 1e-6) / 100; };
      var mR = r2(R.mid);
      var remN = COURSES.length - R.n, need = R.remH ? up((GOAL * TOTAL - R.mid * R.H) / R.remH) : null;
      var needLo = R.remH ? dn((GOAL * TOTAL - R.hi * R.H) / R.remH) : null, needHi = R.remH ? up((GOAL * TOTAL - R.lo * R.H) / R.remH) : null;
      var best = r2((R.mid * R.H + 100 * R.remH) / TOTAL), gap = r2(mR - GOAL);
      var st = !R.remH ? (mR >= GOAL ? 'ok' : 'no') : need <= mR ? 'ok' : need <= 100 ? 'up' : 'no';
      // the lowest letter whose every mark reaches the need: results come out as letters,
      // so only this letter guarantees it (B+ can be 86.01; it reaches 89.87 only at 89.87-89.99)
      function safeGrade(x) {
        for (var i = GRADES.length - 1; i >= 0; i--) { var g = GRADES[i]; if ((g.ex ? g.lo + 0.01 : g.lo) >= x - 1e-9) return g; }
        return null;
      }
      var verdict = ar
        ? { ok: 'على المسار نحو الامتياز', up: 'الامتياز ممكن، ويحتاج رفع مستواك', no: R.remH ? 'الامتياز لم يعد ممكناً حسابياً' : 'دون الامتياز' }[st]
        : { ok: 'On track for excellent', up: 'Excellent is within reach if you raise your level', no: R.remH ? 'Excellent is no longer reachable' : 'Below excellent' }[st];
      if (!R.remH && mR >= GOAL) verdict = ar ? 'معدلك النهائي ممتاز' : 'Your final GPA is excellent';
      box.className = 'card proj ' + st;
      box.appendChild(e('div', { class: 'proj-h' }, [
        e('h3', { class: 'h-font', text: ar ? 'نحو الامتياز (٩٠ من ١٠٠)' : 'Towards excellent (90 of 100)' }),
        e('span', { class: 'proj-v', text: verdict })
      ]));
      // a bar from 70 to 100: the goal line, your GPA, and its range when grades are not exact
      var pos = function (v) { return Math.max(0, Math.min(100, (v - 70) / 30 * 100)); };
      var bar = e('div', { class: 'proj-bar', 'aria-hidden': 'true' }, [
        e('i', { class: 'pb-goal', style: 'inset-inline-start:' + pos(GOAL) + '%' }),
        R.hi > R.lo ? e('i', { class: 'pb-band', style: 'inset-inline-start:' + pos(R.lo) + '%;width:' + (pos(R.hi) - pos(R.lo)) + '%' }) : null,
        e('i', { class: 'pb-you', style: 'inset-inline-start:' + pos(R.mid) + '%' }),
        R.remH ? e('i', { class: 'pb-best', style: 'inset-inline-start:' + pos(best) + '%' }) : null
      ]);
      box.appendChild(bar);
      box.appendChild(e('div', { class: 'proj-ax', 'aria-hidden': 'true' }, [e('span', { text: fmt(70) }), e('span', { text: fmt(80) }), e('span', { text: fmt(90) }), e('span', { text: fmt(100) })]));
      var ul = e('ul', { class: 'proj-l' });
      function li(k, v) { ul.appendChild(e('li', null, [e('span', { class: 'pk', text: k }), e('b', null, v)])); }
      li(ar ? 'معدلك الآن' : 'Your GPA now', [nf(mR) + ' (' + L(R.gMid) + ') ', e('span', { class: gap >= 0 ? 'up' : 'dn', text: gap === 0 ? (ar ? '٩٠ بالضبط' : 'exactly 90') : gap > 0 ? (ar ? 'أعلى من ٩٠ بـ ' : 'above 90 by ') + nf(gap) : (ar ? 'أقل من ٩٠ بـ ' : 'below 90 by ') + nf(-gap) })]);
      if (R.remH) {
        var hrs = ar ? (remN === 1 ? ' في المقرر الباقي (' : remN === 2 ? ' في المقررين الباقيين (' : ' في ' + fmt(remN) + (remN > 10 ? ' مقرراً باقياً (' : ' مقررات باقية (')) + fmt(R.remH) + ' ساعة)' : ' over the ' + remN + ' remaining courses (' + R.remH + ' hours)';
        li(ar ? 'المطلوب في الباقي' : 'Needed in the rest',
          need > 100 ? [ar ? 'متوسط ' + nf(need) + '، أي أكثر من ١٠٠، فهو غير ممكن' : 'an average of ' + nf(need) + ': more than 100, not possible']
          : need <= 0 ? [ar ? 'لا شيء: معدلك فوق ٩٠ حتى لو كانت الدرجة صفراً في الباقي' : 'nothing: you stay above 90 whatever comes']
          : [(ar ? 'متوسط ' : 'an average of ') + nf(need) + (ar ? ' من ١٠٠' : ' of 100') + hrs]);
        var sg = need > 0 && need <= 100 ? safeGrade(need) : null;
        if (sg) {
          var ng = classify(need), sLo = sg.ex ? sg.lo + 0.01 : sg.lo;
          var txt = ar
            ? L(sg) + ' (' + nf(sLo) + ' فأعلى) في كل مقرر يضمنه'
            : L(sg) + ' (' + nf(sLo) + ' or more) in every course guarantees it';
          if (ng.k !== sg.k) {
            var close = sLo - need <= 0.5;
            txt += close
              ? (ar ? '. المطلوب قريب من ' + nf(sLo) + ' في كل مقرر، فلا يكفي ' + L(ng) + ' إلا بأعلى درجاته، من ' + nf(need) + ' إلى ' + nf(ng.hi) : '. You need close to ' + nf(sLo) + ' in each course: ' + L(ng) + ' is enough only at its very top (' + nf(need) + '–' + nf(ng.hi) + ')')
              : (ar ? '، ويكفي ' + L(ng) + ' إن كانت درجاته ' + nf(need) + ' فأعلى' : '; ' + L(ng) + ' is enough only with marks of ' + nf(need) + ' or more');
          }
          li(ar ? 'بالتقدير' : 'As a letter', [txt]);
        }
        if (!R.exactAll && needHi - needLo > 0.05 && need <= 100) li(ar ? 'بحسب درجاتك الفعلية' : 'Depending on your exact marks', [(ar ? 'بين ' : 'between ') + nf(Math.max(0, needLo)) + (ar ? ' و' : ' and ') + nf(Math.min(100, needHi))]);
        li(ar ? 'إن حافظت على مستواك' : 'If you keep your level', [(ar ? 'تتخرج بمعدل ' : 'you graduate with ') + nf(mR) + ' (' + L(R.gMid) + ' ' + D(R.gMid) + ')']);
        li(ar ? 'أعلى ما يمكن' : 'Best possible', [nf(best) + (ar ? ' إن حصلت على ١٠٠ في كل ما بقي' : ' with 100 in everything left')]);
      } else {
        li(ar ? 'النتيجة' : 'Result', [ar ? 'كل المقررات مُدخلة، وهذا معدلك النهائي' : 'Every course is in: this is your final GPA']);
      }
      box.appendChild(ul);
      box.appendChild(e('p', { class: 'proj-n', text: ar
        ? 'يُحسب على درجات المقررات التي أدخلتها وساعاتها في الخطة الأكاديمية (٥). الحد ٩٠ بداية تقدير «ممتاز» في سلم الخطة.'
        : 'Worked out from the courses you entered and their hours in academic plan v5. 90 is where "Excellent" starts on the plan\'s scale.' }));
    }

    function update(persist) {
      COURSES.forEach(paintRow);
      SEMS.forEach(function (S) {
        var n = S.list.filter(function (c) { return !!G[sel[c.id]]; }).length;
        S.chip.hidden = n === 0;
        S.chip.className = 'chip' + (n === S.list.length ? ' done' : '');
        S.chip.textContent = n === S.list.length ? T.done : (ar ? fmt(n) + ' من ' + fmt(S.list.length) : n + ' of ' + S.list.length);
      });
      var R = compute(sel, marks);
      lastR = R;
      paintHero(R); paintProj(R); paintMap(); paintRange(R); paintDock(R);
      resetBtn.hidden = !R; if (!R) disarm();
      $('live').textContent = !R ? '' : R.exactAll ? T.liveExact(f2(R.mid), L(R.gMid) + ' ' + D(R.gMid)) : T.live(f2(R.mid), rangeText(R), L(R.gMid) + ' ' + D(R.gMid));
      if (persist) { save(sel); saveMarks(marks); }
    }

    $('loading').remove();
    $('app').hidden = false;
    sizeMap();
    update(false);
    window.addEventListener('resize', sizeMap);
    window.__gpa = { compute: compute, classify: classify, GRADES: GRADES, COURSES: COURSES }; // for automated checks only
  }
})();
