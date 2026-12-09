/* Academic calendar. Dates come from data/plan.json (the approved academic path for Course 53).
   Used by the home page band and by plan.html; every countdown is worked out from today's date on the device. */
(function () {
  'use strict';
  var N = window.NDU, el = N.el, ar = N.LANG === 'ar', fmt = N.fmt;
  var MON = ar ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
    : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAY = ar ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
    : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var W = ar ? {
    title: 'التقويم الأكاديمي', full: 'الخطة الأكاديمية كاملة', now: 'الآن',
    weekOf: function (w, n) { return 'الأسبوع ' + fmt(w) + ' من ' + fmt(n); },
    semWeek: function (S, w, n) { return S + ' · الأسبوع ' + fmt(w) + ' من ' + fmt(n); },
    before: function (d) { return 'يبدأ البرنامج ' + d; }, after: 'اكتمل البرنامج. مبارك التخرج.',
    thisWeek: 'هذا الأسبوع', next: 'القادم', inWeek: function (k, n) { return 'الأسبوع ' + fmt(k) + ' من ' + fmt(n); },
    hol: 'أقرب إجازة', holNow: 'إجازة جارية', back: function (d) { return 'العودة ' + d; },
    due: 'أقرب تسليم للبحث', tomorrow: 'غداً', key: 'أقرب موعد مهم', day: 'أقرب يوم دارس أو باحث', todayK: 'اليوم:',
    semStart: function (S) { return 'بداية ' + S; }, progEnd: 'نهاية البرنامج',
    left: 'باقي', done: 'انتهى', cur: 'الحالي', running: 'جارٍ', nowOn: 'الآن', today: 'اليوم',
    starts: function (d) { return 'يبدأ ' + d; }, started: function (d) { return 'بدأ ' + d; }, week: 'الأسبوع ', weeks: 'الأسبوع ',
    semLen: function (n) { return n === 1 ? 'أسبوع واحد' : n === 2 ? 'أسبوعان' : (n <= 10 ? fmt(n) + ' أسابيع' : fmt(n) + ' أسبوعاً'); },
    unit: 'وحدة '
  } : {
    title: 'Academic calendar', full: 'Full academic plan', now: 'Now',
    weekOf: function (w, n) { return 'Week ' + w + ' of ' + n; },
    semWeek: function (S, w, n) { return S + ' · week ' + w + ' of ' + n; },
    before: function (d) { return 'The program starts ' + d; }, after: 'The program is complete. Congratulations on graduating.',
    thisWeek: 'This week', next: 'Next', inWeek: function (k, n) { return 'week ' + k + ' of ' + n; },
    hol: 'Next holiday', holNow: 'Holiday now', back: function (d) { return 'Back on ' + d; },
    due: 'Next research deadline', tomorrow: 'Tomorrow', key: 'Next key date', day: 'Next study or research day', todayK: 'Today:',
    semStart: function (S) { return S + ' starts'; }, progEnd: 'Program ends',
    left: '', done: 'Done', cur: 'Current', running: 'Running', nowOn: 'Under way', today: 'Today',
    starts: function (d) { return 'starts ' + d; }, started: function (d) { return 'started ' + d; }, week: 'Week ', weeks: 'Weeks ',
    semLen: function (n) { return n + (n === 1 ? ' week' : ' weeks'); },
    unit: 'Unit: '
  };

  /* ── dates as whole days, so time zones and clocks never shift a countdown ── */
  function idx(iso) { var p = iso.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function today() {
    var q = /[?&]today=(\d{4}-\d{2}-\d{2})(?:&|$)/.exec(location.search); // lets anyone check another day: ?today=2027-01-12
    if (q) return idx(q[1]);
    var d = new Date();
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  }
  function parts(i) { var d = new Date(i * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay() }; }
  // 'long': الخميس ١٠ ديسمبر ٢٠٢٦ · 'mid': ١٠ ديسمبر ٢٠٢٦ · 'short': ١٠ ديسمبر
  function fdate(i, kind) {
    var p = parts(i), s = fmt(p.d) + ' ' + MON[p.m] + (kind === 'short' ? '' : ' ' + fmt(p.y));
    return kind === 'long' ? DAY[p.w] + ' ' + s : s;
  }
  // Hijri exactly as printed in the plan, spaced like the plan: ٠١ / ٠٧ / ١٤٤٨هـ
  function fhijri(h) { return ar ? fmt(h.split('/').join(' / ')) + 'هـ' : h + ' AH'; }
  function count(n) {
    if (ar) return { n: fmt(n), u: n === 1 ? 'يوم' : n === 2 ? 'يومان' : (n <= 10 ? 'أيام' : 'يوماً') };
    return { n: String(n), u: n === 1 ? 'day' : 'days' };
  }
  function inDays(n) {
    if (ar) return n === 0 ? 'اليوم' : n === 1 ? 'غداً' : n === 2 ? 'بعد يومين' : 'بعد ' + fmt(n) + (n <= 10 ? ' أيام' : ' يوماً');
    return n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days';
  }
  function weeks(a, b) { return a === b ? W.week + fmt(a) : W.weeks + fmt(a) + '–' + fmt(b); }
  // first working day after a holiday (the week runs Sunday to Thursday)
  function backDay(i) { i++; while (parts(i).w === 5 || parts(i).w === 6) i++; return i; }

  /* ── where the program stands on a given day ── */
  function state(P, C, t) {
    var w1 = idx(P.week1), last = P.semesters[P.semesters.length - 1], end = idx(last.end);
    var week = Math.floor((t - w1) / 7) + 1;
    var phase = t < w1 ? 'before' : (t > end ? 'after' : 'during');
    var semName = {};
    C.semesters.forEach(function (S) { semName[S.s] = ar ? S.ar : S.en; });
    var cname = {}, cslug = {};
    C.courses.forEach(function (c) { cname[c.id] = ar ? c.ar : c.en; cslug[c.id] = c.slug || ''; });
    var sems = P.semesters.map(function (S) {
      var a = idx(S.start), b = idx(S.end);
      return { S: S, a: a, b: b, name: semName[S.s], st: t > b ? 'done' : (week >= S.w[0] && week <= S.w[1] && phase === 'during' ? 'cur' : 'next') };
    });
    var sem = sems.filter(function (x) { return x.st === 'cur'; })[0] || null;
    var ev = P.events.map(function (e) { return { e: e, a: idx(e.date), b: idx(e.to || e.date) }; });
    function firstFrom(list) { return list.filter(function (x) { return x.b >= t; })[0] || null; }
    var hol = firstFrom(ev.filter(function (x) { return x.e.type === 'holiday'; }));
    // research deadlines first (from the Graduation Research guidelines); after the defence, the next milestone
    var due = firstFrom(ev.filter(function (x) { return x.e.type === 'due'; }));
    var key = due || firstFrom(ev.filter(function (x) { return x.e.type === 'milestone'; }));
    var day = ev.filter(function (x) { return (x.e.type === 'study' || x.e.type === 'research') && x.a >= t; })[0] || null;
    var todays = ev.filter(function (x) { return !x.e.to && x.a === t; });
    var nextSem = sems.filter(function (x) { return x.a > t; })[0] || null;
    var now = [];
    if (phase === 'during') P.courses.forEach(function (c) {
      if (c.span || !c.w || week < c.w[0] || week > c.w[1]) return;
      var u = null;
      (c.units || []).forEach(function (x) { if (week >= x.w[0] && week <= x.w[1]) u = x; });
      now.push({ c: c, name: cname[c.id], k: week - c.w[0] + 1, n: c.w[1] - c.w[0] + 1, unit: u });
    });
    var weekEv = ev.filter(function (x) { return x.e.to && x.a <= t && t <= x.b; })[0]
      || ev.filter(function (x) { return x.e.w === week && x.e.type === 'holiday'; })[0] || null;
    var upcoming = ev.filter(function (x) { return x.a > t; });
    return { t: t, w1: w1, end: end, week: phase === 'during' ? week : null, phase: phase, sems: sems, sem: sem, ev: ev, hol: hol, key: key, keyIsDue: !!due, day: day, todays: todays,
      nextSem: nextSem, now: now, weekEv: weekEv, upcoming: upcoming, cname: cname, cslug: cslug, total: P.weeks };
  }

  /* ── pieces ── */
  function timeline(st) {
    var bar = el('div', { class: 'tl', 'aria-hidden': 'true' });
    var span = st.end - st.w1 + 1;
    st.sems.forEach(function (x) {
      var seg = el('span', { class: 'tl-seg is-' + x.st, style: 'flex-grow:' + (x.S.w[1] - x.S.w[0] + 1) });
      var f = x.st === 'done' ? 100 : (x.st === 'cur' ? Math.min(100, Math.max(0, (st.t - x.a + 1) / (x.b - x.a + 1) * 100)) : 0);
      if (f) seg.appendChild(el('i', { style: 'width:' + f + '%' }));
      bar.appendChild(seg);
    });
    if (st.phase === 'during') bar.appendChild(el('span', { class: 'tl-mark', style: 'inset-inline-start:' + Math.min(100, (st.t - st.w1 + 0.5) / span * 100) + '%' }));
    var list = el('div', { class: 'tl-sems' });
    st.sems.forEach(function (x) {
      var status = x.st === 'done' ? '✓ ' + W.done : x.st === 'cur' ? W.cur : inDays(x.a - st.t);
      list.appendChild(el('div', { class: 'tl-s is-' + x.st }, [
        el('b', { text: x.name }),
        el('span', { text: fdate(x.a, 'mid') }),
        el('em', { text: status })
      ]));
    });
    return [bar, list];
  }
  function line(k, kids) { return el('li', null, [el('span', { class: 'k', text: k })].concat(kids)); }
  function nowCard(st) {
    var card = el('div', { class: 'card cal-now' });
    var top = el('p', { class: 'cal-top' }, [el('span', { class: 'pill-now', text: W.now })]);
    if (st.phase === 'during' && st.sem) top.appendChild(el('b', { text: W.semWeek(st.sem.name, st.week, st.total) }));
    else if (st.phase === 'during') top.appendChild(el('b', { text: W.weekOf(st.week, st.total) }));
    else if (st.phase === 'before') top.appendChild(el('b', { text: W.before(inDays(st.w1 - st.t)) }));
    else top.appendChild(el('b', { text: W.after }));
    card.appendChild(top);
    timeline(st).forEach(function (n) { card.appendChild(n); });
    var ul = el('ul', { class: 'cal-lines' });
    st.todays.forEach(function (x) { ul.appendChild(line(W.todayK, [el('b', { text: ar ? x.e.ar : x.e.en })])); });
    if (st.phase === 'during') {
      if (st.now.length) st.now.forEach(function (x) {
        var kids = [el('b', { text: x.name })];
        var det = [];
        if (x.unit) det.push(W.unit + (ar ? x.unit.ar : x.unit.en));
        if (x.n > 1) det.push(W.inWeek(x.k, x.n));
        if (det.length) kids.push(el('span', { class: 'd', text: det.join(' · ') }));
        ul.appendChild(line(W.thisWeek + ':', kids));
      });
      else if (st.weekEv) ul.appendChild(line(W.thisWeek + ':', [el('b', { text: ar ? st.weekEv.e.ar : st.weekEv.e.en })]));
    }
    var nx = st.upcoming[0]; // strictly after today
    if (nx) ul.appendChild(line(W.next + ':', [el('b', { text: ar ? nx.e.ar : nx.e.en }), el('span', { class: 'd', text: fdate(nx.a, 'long') + ' · ' + inDays(nx.a - st.t) })]));
    if (ul.firstChild) card.appendChild(ul);
    return card;
  }
  function cd(cls, label, n, title, when, extra) {
    var c = count(n);
    return el('div', { class: 'card cd ' + cls }, [
      el('div', { class: 'cd-k', text: label }),
      n == null ? null : el('div', { class: 'cd-n' },
        n === 0 ? [el('b', { class: 'w', text: W.today })]
        : n === 1 ? [el('b', { class: 'w', text: W.tomorrow })]
        : (ar && n === 2) ? [el('span', { class: 'l', text: W.left }), el('b', { text: 'يومان' })] // «٢ يومان» is not Arabic
        : [W.left ? el('span', { class: 'l', text: W.left }) : null, el('b', { text: c.n }), el('span', { text: c.u })]),
      title ? el('div', { class: 'cd-t', text: title }) : null,
      el('div', { class: 'cd-d', text: when[0] }),
      el('div', { class: 'cd-d cd-h', text: when[1] }),
      extra ? el('div', { class: 'cd-x', text: extra }) : null
    ]);
  }
  function countdowns(st) {
    var g = el('div', { class: 'cd-grid' });
    if (st.phase === 'after') return g;
    var h = st.hol;
    if (h) {
      var on = h.a <= st.t;
      g.appendChild(cd('cd-hol' + (on ? ' is-on' : ''), on ? W.holNow : W.hol, on ? null : h.a - st.t, (ar ? h.e.ar : h.e.en) + (h.e.dur ? ' · ' + (ar ? h.e.dur.ar : h.e.dur.en) : ''),
        [fdate(h.a, 'long'), fhijri(h.e.dateH)], on ? W.back(fdate(backDay(h.b), 'long')) : null));
    }
    var k = st.key;
    if (k) {
      var kon = k.a < st.t; // a two-week defence that has already started
      g.appendChild(cd('cd-due', st.keyIsDue ? W.due : W.key, kon ? null : k.a - st.t, (ar ? k.e.ar : k.e.en) + (k.e.dur ? ' · ' + (ar ? k.e.dur.ar : k.e.dur.en) : ''),
        [fdate(k.a, 'long'), fhijri(k.e.dateH)], kon ? W.nowOn : null));
    }
    var dy = st.day;
    if (dy) g.appendChild(cd('cd-day', W.day, dy.a - st.t, ar ? dy.e.ar : dy.e.en, [fdate(dy.a, 'long'), fhijri(dy.e.dateH)]));
    if (st.nextSem) g.appendChild(cd('cd-sem', W.semStart(st.nextSem.name), st.nextSem.a - st.t, null, [fdate(st.nextSem.a, 'long'), fhijri(st.nextSem.S.startH)]));
    else {
      var last = st.sems[st.sems.length - 1];
      g.appendChild(cd('cd-sem', W.progEnd, st.end - st.t, null, [fdate(st.end, 'long'), fhijri(last.S.endH)]));
    }
    return g;
  }

  /* ── home page band ── */
  function band(host) {
    return Promise.all([N.getJSON('data/plan.json'), N.courses()]).then(function (r) {
      var st = state(r[0], r[1], today());
      host.appendChild(el('section', { class: 'cal', 'aria-labelledby': 'cal-h' }, [
        el('div', { class: 'cal-h' }, [
          el('h2', { class: 'h-font', id: 'cal-h', text: W.title }),
          el('a', { href: 'plan.html', text: W.full + ' ›' }) // › is mirrored automatically in Arabic
        ]),
        nowCard(st),
        countdowns(st)
      ]));
      return st;
    });
  }

  window.NDUPlan = { W: W, idx: idx, today: today, fdate: fdate, fhijri: fhijri, inDays: inDays, weeks: weeks, count: count,
    state: state, nowCard: nowCard, countdowns: countdowns, band: band };
})();
