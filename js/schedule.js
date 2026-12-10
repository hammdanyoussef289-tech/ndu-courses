/* Weekly class schedule: the "now" card on the home page and the week page (schedule.html).
   Data: data/schedule.json, one file per study week, replaced each week from the official programme.
   Times are Riyadh time whatever the device's zone. ?now=2026-12-15T08:40 shows any moment. */
(function () {
  var N = window.NDU, el = N.el, ar = N.LANG === 'ar', fmt = N.fmt, LA = ar ? 'ar' : null;
  var TZ = 'Asia/Riyadh';
  var DAY = ar ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ar ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  function idx(iso) { var p = iso.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }
  function mins(hm) { var p = hm.split(':'); return +p[0] * 60 + +p[1]; }
  function iso(i) { return new Date(i * 864e5).toISOString().slice(0, 10); }

  // the moment in Riyadh: day index and seconds since midnight
  var fake = /[?&]now=(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(location.search), fakeAt = Date.now();
  function now() {
    if (fake) { var s = +fake[2] * 3600 + +fake[3] * 60 + Math.floor((Date.now() - fakeAt) / 1000); return { d: idx(fake[1]), s: s }; }
    var p = {};
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { d: idx(p.year + '-' + p.month + '-' + p.day), s: (+p.hour % 24) * 3600 + +p.minute * 60 + +p.second };
  }
  function wday(i) { return new Date(i * 864e5).getUTCDay(); }
  function gdate(i, noDay) { var d = new Date(i * 864e5); return (noDay ? '' : DAY[d.getUTCDay()] + ' ') + fmt(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()] + ' ' + fmt(d.getUTCFullYear()); }
  function hijri(i) {
    try {
      return new Intl.DateTimeFormat(ar ? 'ar-SA-u-ca-islamic-umalqura-nu-arab' : N.UI + '-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(i * 864e5 + 43200000));
    } catch (e) { return ''; }
  }
  function hm(m) { var h = Math.floor(m / 60), x = m % 60, s = (h < 10 ? '0' : '') + h + ':' + (x < 10 ? '0' : '') + x; return ar ? fmt(s) : s; }
  function hms(sec) { var h = Math.floor(sec / 3600) % 24, m = Math.floor(sec % 3600 / 60), x = sec % 60, t = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; return ar ? fmt(t) : t; }
  function span2(a, b) { return ar ? hm(a) + ' \u200F–\u200F ' + hm(b) : hm(a) + '–' + hm(b); }
  function clock(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var t = (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
    return ar ? fmt(t) : t;
  }
  function inWords(sec) {
    var m = Math.ceil(sec / 60);
    if (m < 60) return ar ? arMin(m) : m + ' min';
    var h = Math.floor(m / 60), r = m % 60;
    return ar ? (h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : fmt(h) + (h <= 10 ? ' ساعات' : ' ساعة')) + (r ? ' و' + arMin(r) : '') : h + ' h' + (r ? ' ' + r + ' min' : '');
  }
  // Arabic counted noun: 1 دقيقة, 2 دقيقتان, 3-10 دقائق, 11+ دقيقة
  function arMin(m) { return m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتان' : fmt(m) + (m <= 10 ? ' دقائق' : ' دقيقة'); }

  // each day's items with real start and end minutes
  function prep(S) {
    var P = {}; S.periods.forEach(function (p) { P[p.n] = p; });
    // English and French: the week's Arabic texts are swapped for their lines in S.i18n (a missing line stays Arabic)
    if (!ar && !S.local) {
      var tr = function (v) { var x = v && S.i18n && S.i18n[v]; return x ? (N.UI === 'fr' ? x.fr || x.en : x.en) || v : v; };
      Object.keys(S.courses).forEach(function (k) { var c = S.courses[k]; c.ar = N.tx(c); });
      S.source = tr(S.source);
      S.days.forEach(function (D) {
        if (D.allDay) D.allDay.t = tr(D.allDay.t);
        D.items.forEach(function (it) { ['t', 'by', 'note', 'hall'].forEach(function (k) { if (it[k]) it[k] = tr(it[k]); }); });
      });
      S.local = true;
    }
    S.days.forEach(function (D) {
      D.i = idx(D.date);
      D.items.forEach(function (it) {
        it.a = mins(it.from || P[it.p[0]].from); it.b = mins(it.to || P[it.p[it.p.length - 1]].to);
        it.C = S.courses[it.c] || { ar: it.c, color: '#4A545C' };
      });
      D.items.sort(function (x, y) { return x.a - y.a; });
    });
    S.days.sort(function (x, y) { return x.i - y.i; });
    return S;
  }
  // one study week on the page (the author's rule, 2026-12-10): a week's days (Sunday to Saturday) all stay, past ones too,
  // while one of them is today or later. Once its last day is over (Thursday, as a rule) the whole week drops off by itself,
  // and so does a day left over from an earlier week once it is over.
  function thisWeek(S, d) {
    var keep = {};
    function wk(i) { return i - wday(i); }
    S.days.forEach(function (D) { if (D.i >= d) keep[wk(D.i)] = 1; });
    S.days = S.days.filter(function (D) { return keep[wk(D.i)]; });
    return S;
  }
  function pnames(it) {
    var w = ar ? ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'] : null;
    if (ar) return it.p.length > 1 ? 'الفترتان ' + w[it.p[0]] + ' و' + w[it.p[it.p.length - 1]] : 'الفترة ' + w[it.p[0]];
    return (it.p.length > 1 ? 'Periods ' : 'Period ') + it.p.join(' & ');
  }

  // where we are now: before / now / break / done / off / stale
  function state(S, T) {
    var m = T.s / 60, D = S.days.filter(function (x) { return x.i === T.d; })[0];
    var later = S.days.filter(function (x) { return x.i > T.d; })[0] || null;
    if (D && D.items.length) {
      var its = D.items, cur = its.filter(function (x) { return m >= x.a && m < x.b; })[0];
      if (cur) return { ph: 'now', D: D, cur: cur, next: its[its.indexOf(cur) + 1] || null };
      if (m < its[0].a) return { ph: 'before', D: D, next: its[0] };
      var nx = its.filter(function (x) { return x.a > m; })[0];
      if (nx) return { ph: 'break', D: D, next: nx, prev: its[its.indexOf(nx) - 1] };
      return { ph: 'done', D: D, nextDay: later };
    }
    if (later) return { ph: 'off', nextDay: later };
    return { ph: 'stale' };
  }

  /* ── home: the "now" card ── */
  function nowCard(host) {
    return Promise.all([N.getJSON('data/schedule.json?t=' + Math.floor(Date.now() / 6e5)), N.getJSON('data/plan.json').catch(function () { return null; })]).then(function (r) {
      var S = prep(r[0]), plan = r[1];
      var card = el('section', { class: 'card raised nowc', 'aria-labelledby': 'h-now' });
      host.appendChild(card);
      var last = '';
      function tick() {
        var T = now(), st = state(S, T), key = st.ph + (st.cur ? st.cur.a : '') + (st.next ? st.next.a : '') + T.d;
        if (key !== last) { last = key; draw(T, st); }
        live(T, st);
      }
      var R = 2 * Math.PI * 44, ring, cd, sub, clk;
      function draw(T, st) {
        card.innerHTML = ''; ring = cd = sub = clk = null;
        var wk = plan ? Math.floor((T.d - idx(plan.week1)) / 7) + 1 : S.week;
        var exam = (st.cur && st.cur.kind === 'exam') || (st.ph === 'before' && st.next.kind === 'exam') || (st.ph === 'break' && st.next.kind === 'exam');
        card.className = 'card raised nowc' + (exam ? ' exam' : '') + ' ph-' + st.ph;
        card.appendChild(el('div', { class: 'nhead' }, [
          el('div', null, [
            el('h2', { id: 'h-now', class: 'h-font', text: st.ph === 'now' ? (ar ? 'الآن' : 'Now') : st.ph === 'break' ? (ar ? 'استراحة' : 'Break') : (ar ? 'جدول اليوم' : 'Today') }),
            el('p', { class: 'nd' }, [el('b', { text: gdate(T.d) }), el('span', { text: hijri(T.d) })])
          ]),
          el('div', { class: 'nclk' }, [clk = el('b', { dir: 'ltr', 'aria-live': 'off', text: hms(T.s) }), el('span', { class: 'nwk', text: ar ? 'الأسبوع ' + fmt(wk) : 'Week ' + wk })])
        ]));
        var body = el('div', { class: 'nbody' });
        card.appendChild(body);
        function item(it, lab) {
          var C = it.C, link = C.slug ? 'course.html?c=' + C.slug : null;
          return el('div', { class: 'nit' + (it.kind === 'exam' ? ' ex' : ''), style: '--cc:' + C.color }, [
            lab ? el('span', { class: 'nl', text: lab }) : null,
            link ? el('a', { class: 'nc', href: link, lang: LA, text: C.ar }) : el('b', { class: 'nc', lang: LA, text: C.ar }),
            it.t && it.t !== C.ar ? el('span', { class: 'nt', lang: LA, text: it.t }) : null,
            el('span', { class: 'nm' }, [span2(it.a, it.b), it.hall ? ' · ' + it.hall : '', it.by ? ' · ' + it.by : '']),
            it.note ? el('span', { class: 'nn', lang: LA, text: it.note }) : null
          ]);
        }
        if (st.ph === 'now' || st.ph === 'before' || st.ph === 'break') {
          var focus = st.ph === 'now' ? st.cur : st.next;
          var svg = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="rt"/><circle cx="50" cy="50" r="44" class="rf" stroke-dasharray="' + R.toFixed(1) + '" stroke-dashoffset="' + R.toFixed(1) + '"/></svg>';
          var rg = el('div', { class: 'nring', html: svg }, [cd = el('b', { class: 'ncd' }), sub = el('span', { class: 'nsub' })]);
          ring = rg.querySelector('.rf');
          body.appendChild(rg);
          var lab = st.ph === 'now' ? (focus.kind === 'exam' ? (ar ? 'الاختبار جارٍ' : 'Exam in progress') : pnames(focus)) : st.ph === 'before' ? (focus.kind === 'exam' ? (ar ? 'اليوم اختبار' : 'Exam today') : (ar ? 'أول حصة اليوم' : 'First class today')) : (ar ? 'الحصة التالية' : 'Next class');
          var col = el('div', { class: 'ncol' }, [item(focus, lab)]);
          if (st.ph === 'now' && st.next) col.appendChild(el('div', { class: 'nnext' }, [el('span', { class: 'nl', text: ar ? 'بعدها' : 'Then' }), el('span', { lang: LA, text: st.next.C.ar + (st.next.t && st.next.t !== st.next.C.ar ? ' · ' + st.next.t : '') }), el('span', { class: 'nm', text: hm(st.next.a) })]));
          if (st.ph === 'now' && !st.next) col.appendChild(el('div', { class: 'nnext' }, [el('span', { class: 'nl', text: ar ? 'آخر حصة اليوم' : 'Last class today' })]));
          body.appendChild(col);
        } else if (st.ph === 'done' || st.ph === 'off') {
          var Dn = st.nextDay;
          body.appendChild(el('div', { class: 'nidle' }, [
            el('b', { text: st.ph === 'done' ? (ar ? 'انتهت حصص اليوم' : 'Classes are over for today')
              : wday(T.d) >= 5 ? (ar ? 'لا حصص اليوم، إجازة نهاية الأسبوع' : 'No classes today: weekend')
              : (ar ? 'جدول اليوم لم يُضف بعد' : 'Today\'s schedule is not up yet') }),
            Dn ? el('span', { text: (Dn.i - T.d === 1 ? (ar ? 'غداً' : 'Tomorrow') : (st.ph === 'off' && wday(T.d) < 5 ? (ar ? 'الجدول المنشور يبدأ ' : 'The published week starts ') + gdate(Dn.i) : DAY[wday(Dn.i)])) + (ar ? '، أول حصة ' : ', first class ') + hm(Dn.items[0].a) }) : el('span', { text: ar ? 'انتهى جدول هذا الأسبوع.' : 'This week\'s schedule is over.' })
          ]));
          if (Dn) body.appendChild(el('div', { class: 'ncol' }, [item(Dn.items[0])]));
        } else {
          body.appendChild(el('div', { class: 'nidle' }, [el('b', { text: ar ? 'لم يُنشر جدول هذا الأسبوع بعد' : 'This week\'s schedule is not up yet' }), el('span', { text: ar ? 'يظهر هنا حين يُضاف.' : 'It will show here once added.' })]));
        }
        var D = st.D;
        if (D && D.allDay) card.appendChild(el('p', { class: 'nall', lang: LA }, [el('b', { text: ar ? 'طوال اليوم: ' : 'All day: ' }), D.allDay.t + ' (' + span2(mins(D.allDay.from), mins(D.allDay.to)) + ')']));
        card.appendChild(el('a', { class: 'nmore', href: 'schedule.html' }, [ar ? 'جدول الأسبوع كاملاً' : 'The whole week', el('span', { html: N.ICON.fwd })]));
      }
      // the ring is ~96px inside on phones: smaller type for long readings (h:mm:ss)
      function setCd(t, sec) {
        cd.textContent = t;
        cd.classList.toggle('long', t.length >= 7);
        cd.setAttribute('aria-label', inWords(sec));
      }
      function live(T, st) {
        if (clk) clk.textContent = hms(T.s);
        if (!cd) return;
        var m = T.s;
        if (st.ph === 'now') {
          var a = st.cur.a * 60, b = st.cur.b * 60, f = (m - a) / (b - a);
          setCd(clock(b - m), b - m); sub.textContent = ar ? 'متبقٍّ على النهاية' : 'left';
          ring.setAttribute('stroke-dashoffset', (R * (1 - f)).toFixed(1));
        } else {
          var to = st.next.a * 60, from = st.ph === 'break' ? st.prev.b * 60 : to - 3600, g = Math.min(1, Math.max(0, (m - from) / (to - from)));
          setCd(clock(to - m), to - m); sub.textContent = ar ? 'حتى البداية' : 'to start';
          ring.setAttribute('stroke-dashoffset', (R * (1 - g)).toFixed(1));
        }
      }
      tick(); setInterval(tick, 1000);
    }).catch(function () {});
  }

  /* ── schedule.html: the week, one day at a time ── */
  function weekPage(main) {
    return N.getJSON('data/schedule.json?t=' + Math.floor(Date.now() / 6e5)).then(function (S0) {
      var T = now(), S = thisWeek(prep(S0), T.d);
      var wclk = el('b', { dir: 'ltr', text: hms(T.s) });
      var clkLine = el('p', { class: 'wclk' }, [el('span', { text: (ar ? 'الآن بتوقيت الرياض: ' : 'Riyadh time now: ') + gdate(T.d) + ' · ' }), wclk]);
      // a page left open past midnight loads again, so a week that has just ended drops off there too
      function tickDay() { var t = now(); if (t.d !== T.d) { location.reload(); return null; } return t; }
      if (!S.days.length) {
        main.appendChild(el('div', { class: 'wtop' }, [clkLine]));
        main.appendChild(el('div', { class: 'card wnone' }, [el('div', { class: 'nidle' }, [
          el('b', { text: ar ? 'لم يُنشر جدول الأسبوع الجديد بعد' : 'The new week\'s schedule is not up yet' }),
          el('span', { text: ar ? 'يظهر هنا حين يُضاف.' : 'It will show here once added.' })
        ])]));
        setInterval(function () { var t = tickDay(); if (t) wclk.textContent = hms(t.s); }, 1000);
        return S;
      }
      var pick = S.days.filter(function (D) { return D.i === T.d; })[0] || S.days.filter(function (D) { return D.i > T.d; })[0] || S.days[0];
      var cur = S.days.indexOf(pick);
      var tabs = el('div', { class: 'wtabs', role: 'tablist' });
      var panel = el('div', { class: 'wpanel', role: 'tabpanel' });
      var legend = el('ul', { class: 'wlegend' });
      var seen = {};
      S.days.forEach(function (D) { D.items.forEach(function (it) { if (!seen[it.c]) { seen[it.c] = 1; legend.appendChild(el('li', { style: '--cc:' + it.C.color, lang: LA, text: it.C.ar })); } }); });
      S.days.forEach(function (D, k) {
        tabs.appendChild(el('button', { type: 'button', role: 'tab', class: 'wtab' + (D.i === T.d ? ' today' : ''), onclick: function () { show(k); } }, [
          el('b', { text: DAY[wday(D.i)] }), el('span', { text: gdate(D.i, true).replace(/ [^ ]+$/, '') }), D.i === T.d ? el('i', { text: ar ? 'اليوم' : 'Today' }) : null
        ]));
      });
      main.appendChild(el('div', { class: 'wtop' }, [clkLine, tabs]));
      main.appendChild(panel);
      main.appendChild(legend);
      main.appendChild(el('p', { class: 'wsrc muted', text: (ar ? 'المصدر: ' : 'Source: ') + S.source + (ar ? '. الأوقات بتوقيت الرياض.' : '. Times are Riyadh time.') }));
      var nowLine = null;
      function show(k) {
        cur = k; var D = S.days[k];
        [].forEach.call(tabs.children, function (b, j) { b.setAttribute('aria-selected', String(j === k)); });
        panel.innerHTML = ''; nowLine = null;
        panel.appendChild(el('div', { class: 'wday' }, [el('h2', { class: 'h-font', text: gdate(D.i) }), el('span', { text: hijri(D.i) })]));
        if (D.allDay) panel.appendChild(el('p', { class: 'nall', lang: LA }, [el('b', { text: ar ? 'طوال اليوم: ' : 'All day: ' }), D.allDay.t + ' (' + span2(mins(D.allDay.from), mins(D.allDay.to)) + ')']));
        var ol = el('ol', { class: 'wline' });
        D.items.forEach(function (it, j) {
          var prev = D.items[j - 1];
          if (prev && it.a - prev.b >= 20) ol.appendChild(el('li', { class: 'wbreak', 'data-a': prev.b, 'data-b': it.a }, [el('span', { text: (ar ? 'استراحة ' : 'Break ') + inWords((it.a - prev.b) * 60) })]));
          var C = it.C, link = C.slug ? 'course.html?c=' + C.slug : null;
          ol.appendChild(el('li', { class: 'wit' + (it.kind === 'exam' ? ' ex' : ''), style: '--cc:' + C.color, 'data-a': it.a, 'data-b': it.b }, [
            el('div', { class: 'wtime' }, [el('b', { text: hm(it.a) }), el('span', { text: hm(it.b) })]),
            el('div', { class: 'wcd' }, [
              el('span', { class: 'wp', text: pnames(it) }),
              link ? el('a', { class: 'wc', href: link, lang: LA, text: C.ar }) : el('b', { class: 'wc', lang: LA, text: C.ar }),
              it.t && it.t !== C.ar ? el('span', { class: 'wt', lang: LA, text: it.t }) : null,
              it.by ? el('span', { class: 'wby', lang: LA, text: it.by }) : null,
              it.note ? el('span', { class: 'wnote', lang: LA, text: it.note }) : null,
              it.hall ? el('span', { class: 'whall', lang: LA, text: it.hall }) : null,
              el('i', { class: 'wbar' })
            ])
          ]));
        });
        panel.appendChild(ol);
        mark();
      }
      // today: colour what is over, fill the running class and draw the red "now" line
      function mark() {
        var D = S.days[cur], t = now(), m = t.s / 60;
        [].forEach.call(panel.querySelectorAll('.wline > li'), function (li) {
          var a = +li.getAttribute('data-a'), b = +li.getAttribute('data-b'), on = D.i === t.d && m >= a && m < b;
          li.classList.toggle('over', D.i < t.d || (D.i === t.d && m >= b));
          li.classList.toggle('on', on);
          var bar = li.querySelector('.wbar'); if (bar) bar.style.width = on ? ((m - a) / (b - a) * 100).toFixed(1) + '%' : '';
          var nl = li.querySelector('.wnow');
          if (on && !nl) li.appendChild(nl = el('span', { class: 'wnow' }));
          if (!on && nl) nl.remove();
          if (on) nl.textContent = (ar ? 'الآن ' : 'Now ') + hm(Math.floor(m)) + (li.classList.contains('wit') ? (ar ? ' · بقي ' : ' · ') + clock((b - m) * 60) + (ar ? '' : ' left') : '');
        });
      }
      show(cur);
      setInterval(function () { var t = tickDay(); if (!t) return; wclk.textContent = hms(t.s); mark(); }, 1000);
      // phones: swipe between days (in Arabic the next day sits to the left)
      var x0 = null, y0 = null;
      panel.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
      panel.addEventListener('touchend', function (e) {
        if (x0 == null) return;
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
        var k = cur + ((dx > 0) === ar ? 1 : -1);
        if (k >= 0 && k < S.days.length) { show(k); tabs.children[k].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
      });
      return S;
    });
  }

  window.NDUSched = { nowCard: nowCard, weekPage: weekPage };
})();
