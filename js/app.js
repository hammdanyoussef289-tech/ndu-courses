/* Shared code: language, header/footer, sign-in, and progress storage. */
(function () {
  'use strict';

  var STR = {
    ar: {
      site: 'مكتبة المقررات', program: 'ماجستير العلوم العسكرية', uni: 'جامعة الملك سلمان للدفاع الوطني',
      langBtn: 'English', langLabel: 'اللغة', progress: 'تقدّمي', search: 'البحث في المقررات', signIn: 'تسجيل الدخول', menu: 'القائمة', signOut: 'تسجيل الخروج', home: 'الرئيسية',
      preparedBy: 'إعداد', authorName: 'الرائد الطيران/ عبدالرحمن بن سعد الهريش', cohort: 'الدورة (٥٣)',
      disclaimer: 'جهد شخصي من المُعِدّ لزملائه الدارسين، وليس موقعاً رسمياً للجامعة.',
      aboutH: 'عن الموقع', about: 'أُعدّ الموقع على الخطة الأكاديمية وكراسات المقررات المعتمدة، والمرجع النهائي هو المواد الرسمية للجامعة.',
      fbAsk: 'لملاحظاتك:', fbLink: 'أرسل ملاحظة',
      localNote: 'تقدّمك محفوظ على هذا الجهاز فقط. سجّل الدخول ليُحفظ في حسابك وتجده على أي جهاز.',
      localMode: 'الموقع في وضع التجربة: الحسابات تُفعَّل بعد ربط قاعدة البيانات، وتقدّمك محفوظ على هذا الجهاز.',
      theme: 'المظهر', themes: { light: 'نهاري', dark: 'ليلي', auto: 'تلقائي' }, themeAuto: 'تلقائي (حسب الجهاز)',
      backCourse: 'العودة إلى صفحة المقرر', loading: 'جارٍ التحميل…', loadErr: 'تعذّر تحميل البيانات. أعد تحميل الصفحة.',
      of: 'من', q: 'سؤال', qs: 'سؤالاً', topics: 'مواضيع', topic: 'موضوع', chapter: 'الفصل',
      hoursAcad: function (h) { return h === 1 ? 'ساعة أكاديمية واحدة' : h === 2 ? 'ساعتان أكاديميتان' : (h <= 10 ? fmt(h) + ' ساعات أكاديمية' : fmt(h) + ' ساعة أكاديمية'); },
      hours: function (h) { return h === 1 ? 'ساعة واحدة' : h === 2 ? 'ساعتان' : (h <= 10 ? fmt(h) + ' ساعات' : fmt(h) + ' ساعة'); },
      courses: function (n) { return n === 1 ? 'مقرر واحد' : n === 2 ? 'مقرران' : (n <= 10 ? fmt(n) + ' مقررات' : fmt(n) + ' مقرراً'); },
      ofGpa: 'من\u00a0المعدل\u00a0العام' // no-break spaces keep the phrase on one line, as in the calculator
    },
    en: {
      site: 'Course Library', program: 'Master of Military Sciences', uni: 'King Salman University for National Defense',
      langBtn: 'عربي', langLabel: 'Language', progress: 'My progress', search: 'Search all courses', signIn: 'Sign in', menu: 'Menu', signOut: 'Sign out', home: 'Home',
      preparedBy: 'Prepared by', authorName: 'Major Abdulrahman bin Saad Al-Huraish', cohort: 'Course 53',
      disclaimer: 'A personal effort by the author for fellow students, not an official university website.',
      aboutH: 'About the site', about: 'Built on the academic plan and the approved course books; the university\'s official materials remain the final reference.',
      fbAsk: 'Feedback:', fbLink: 'Send a note',
      localNote: 'Your progress is saved on this device only. Sign in to keep it in your account on any device.',
      localMode: 'Trial mode: accounts switch on once the database is connected. Your progress is saved on this device.',
      theme: 'Appearance', themes: { light: 'Light', dark: 'Dark', auto: 'Auto' }, themeAuto: 'Auto (follows the device)',
      backCourse: 'Back to the course page', loading: 'Loading…', loadErr: 'Could not load the data. Reload the page.',
      of: 'of', q: 'question', qs: 'questions', topics: 'topics', topic: 'topic', chapter: 'Chapter',
      hoursAcad: function (h) { return h + (h === 1 ? ' academic hour' : ' academic hours'); },
      hours: function (h) { return h + (h === 1 ? ' hour' : ' hours'); },
      courses: function (n) { return n + (n === 1 ? ' course' : ' courses'); },
      ofGpa: 'of the overall\u00a0GPA'
    }
  };

  /* ── language ──
     UI is what the reader chose: ar, en or fr. LANG is what the page code builds in: French pages are built
     in English (the left-to-right branch of every page) and js/i18n-fr.js turns the English into French
     before the page is painted. Course content (questions, PDFs, handbook) stays Arabic in every language. */
  var UI = 'ar';
  try { var sv = localStorage.getItem('ndu.lang'); UI = sv === 'en' || sv === 'fr' ? sv : 'ar'; } catch (e) {}
  var LANG = UI === 'ar' ? 'ar' : 'en';
  document.documentElement.lang = UI;
  document.documentElement.dir = UI === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.classList.add('ui-' + UI);
  if (UI === 'fr') {
    var me = document.currentScript && document.currentScript.src;
    document.write('<script src="js/i18n-fr.js' + (me && me.indexOf('?') > -1 ? me.slice(me.indexOf('?')) : '') + '"><\/script>');
  }
  var LANGS = [{ k: 'ar', n: 'العربية', s: 'ع' }, { k: 'en', n: 'English', s: 'EN' }, { k: 'fr', n: 'Français', s: 'FR' }];

  /* ── appearance: day («نهاري»), night («ليلي») or automatic («تلقائي», the default: as the device is set) ──
     The choice stays on this device (localStorage ndu.theme = light | dark; automatic leaves nothing). It is applied
     here, in the <head>, before the page is painted, so a page never flashes white at night. On automatic the page
     also follows the device when it changes (a phone that turns dark at sunset), and a choice made in one tab
     reaches the site's other open tabs. The night colours are at the end of css/site.css. */
  var THEMES = ['light', 'dark', 'auto'], THEME = 'auto', themeUI = [];
  function themeOf(v) { return v === 'light' || v === 'dark' ? v : 'auto'; }
  try { THEME = themeOf(localStorage.getItem('ndu.theme')); } catch (e) {}
  var darkQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var dark = THEME === 'dark' || (THEME === 'auto' && !!darkQ && darkQ.matches);
    var h = document.documentElement;
    if (h.getAttribute('data-theme') !== (dark ? 'dark' : 'light')) {
      // the colours change at once: no fade on the elements that animate their colours
      h.classList.add('theme-swap');
      h.setAttribute('data-theme', dark ? 'dark' : 'light');
      if (document.body) window.getComputedStyle(document.body).backgroundColor;
      h.classList.remove('theme-swap');
    }
    themeUI.forEach(function (f) { f(); });
  }
  applyTheme();
  if (darkQ) {
    var onQ = function () { if (THEME === 'auto') applyTheme(); };
    if (darkQ.addEventListener) darkQ.addEventListener('change', onQ); else if (darkQ.addListener) darkQ.addListener(onQ);
  }
  window.addEventListener('storage', function (e) { if (e.key === 'ndu.theme') { THEME = themeOf(e.newValue); applyTheme(); } });
  function setTheme(v) {
    THEME = themeOf(v);
    try { if (THEME === 'auto') localStorage.removeItem('ndu.theme'); else localStorage.setItem('ndu.theme', THEME); } catch (e) {}
    applyTheme();
  }
  function t(k) { return STR[LANG][k]; }
  // English labels for the Arabic example words offered under the search boxes (the search itself runs on the Arabic word)
  var GLOSS = {
    'مركز الثقل': 'Centre of gravity', 'الحالة النهائية': 'End state', 'خطوط العمليات': 'Lines of operation', 'الذروة': 'Culmination',
    'الفروض': 'Hypotheses', 'العينة': 'Sample', 'الاقتباس': 'Quotation', 'المنهج الوصفي': 'Descriptive method',
    'الإيجاز': 'Briefing', 'هيئة الأركان': 'Staff', 'السيطرة العملياتية': 'Operational control', 'الأوامر': 'Orders',
    'التضخم': 'Inflation', 'الإعلام العسكري': 'Military media', 'مبدأ التمييز': 'Principle of distinction', 'الموازنة العامة': 'Public budget',
    'كلاوزفيتز': 'Clausewitz', 'الاحتكاك': 'Friction', 'صن تزو': 'Sun Tzu', 'الحرب الهجينة': 'Hybrid warfare',
    'الردع': 'Deterrence', 'العقيدة العسكرية': 'Military doctrine', 'الغايات والوسائل': 'Ends and means', 'الاستراتيجية الكبرى': 'Grand strategy',
    'التخطيط الاستراتيجي': 'Strategic planning', 'إدارة المخاطر': 'Risk management', 'الميزانية': 'Budget', 'الحوكمة': 'Governance',
    'خطة البحث': 'Research plan', 'المناقشة': 'Thesis defence', 'التوصيات': 'Recommendations'
  };
  function gloss(w) { return LANG === 'ar' ? w : GLOSS[w] || w; }
  function setLang(l) { try { localStorage.setItem('ndu.lang', l); } catch (e) {} location.reload(); }
  // a text in the reader's language from an object with ar / en / fr (or titleAr-style) fields; Arabic when a translation is missing
  function tx(o, arKey) {
    if (!o) return '';
    var ar = arKey ? o[arKey] : o.ar;
    return UI === 'fr' ? (o.fr || o.en || ar) : UI === 'en' ? (o.en || ar) : ar;
  }
  // a bank section's title in the reader's language
  function secT(s) { return s ? tx(s, 'title') : ''; }
  // a bank reference written in Arabic (pages ١-١ إلى ١-٣, paragraphs ٣/أ و ب) for an English or French page
  var ALET = { 'أ': 'a', 'ب': 'b', 'ج': 'c', 'د': 'd', 'ه': 'e', 'هـ': 'e', 'و': 'f', 'ز': 'g', 'ح': 'h', 'ط': 'i', 'ي': 'j', 'ك': 'k', 'ل': 'l', 'م': 'm' };
  function refLat(v) {
    if (LANG === 'ar' || v == null) return v;
    return String(v).replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); })
      .replace(/\s+إلى\s+/g, ' to ').replace(/\s+و\s+/g, ' and ')
      .replace(/(^|[\/–\s])(هـ|[أبجدهوزحطيكلم])(?=$|[\/–\s])/g, function (m, a, l) { return a + ALET[l]; });
  }
  // the language switcher: a button that opens a short list of the three languages
  function langPick(cls) {
    var cur = LANGS.filter(function (x) { return x.k === UI; })[0];
    var list = el('div', { class: 'lmenu', role: 'menu', hidden: true }, LANGS.map(function (x) {
      return el('button', { type: 'button', role: 'menuitemradio', 'aria-checked': x.k === UI ? 'true' : 'false', lang: x.k, class: x.k === UI ? 'on' : null, text: x.n, onclick: function () { if (x.k !== UI) setLang(x.k); else hide(); } });
    }));
    var b = el('button', { type: 'button', class: 'nbtn ghost lbtn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': STR[LANG].langLabel, title: STR[LANG].langLabel, html: ICON.globe }, [el('span', { lang: UI, text: cur.s })]);
    function hide() { list.hidden = true; b.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', out, true); document.removeEventListener('keydown', esc); }
    function out(e) { if (!w.contains(e.target)) hide(); }
    function esc(e) { if (e.key === 'Escape') { hide(); b.focus(); } }
    b.addEventListener('click', function () {
      if (!list.hidden) return hide();
      list.hidden = false; b.setAttribute('aria-expanded', 'true');
      document.addEventListener('click', out, true); document.addEventListener('keydown', esc);
    });
    var w = el('span', { class: 'lsw ' + (cls || '') }, [b, list]);
    return w;
  }
  // the three languages side by side, for the side menu
  function langRow() {
    return el('div', { class: 'lrow', role: 'group', 'aria-label': STR[LANG].langLabel }, LANGS.map(function (x) {
      return el('button', { type: 'button', class: 'btn' + (x.k === UI ? ' on' : ''), lang: x.k, 'aria-pressed': x.k === UI ? 'true' : 'false', text: x.n, onclick: function () { if (x.k !== UI) setLang(x.k); } });
    }));
  }
  function themeIcon(v) { return v === 'light' ? ICON.sun : v === 'dark' ? ICON.moon : ICON.auto; }
  // the appearance: a button beside the languages in the header, with a short list (screens 1024px wide and more)
  function themePick(cls) {
    var T = STR[LANG], b = el('button', { type: 'button', class: 'nbtn ghost icon tbtn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'aria-label': T.theme, title: T.theme });
    var items = THEMES.map(function (v) {
      return el('button', { type: 'button', role: 'menuitemradio', 'data-v': v, html: themeIcon(v), onclick: function () { setTheme(v); hide(); b.focus(); } }, [el('span', { text: v === 'auto' ? T.themeAuto : T.themes[v] })]);
    });
    var list = el('div', { class: 'lmenu tmenu', role: 'menu', 'aria-label': T.theme, hidden: true }, items);
    function hide() { list.hidden = true; b.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', out, true); document.removeEventListener('keydown', esc); }
    function out(e) { if (!w.contains(e.target)) hide(); }
    function esc(e) { if (e.key === 'Escape') { hide(); b.focus(); } }
    b.addEventListener('click', function () {
      if (!list.hidden) return hide();
      list.hidden = false; b.setAttribute('aria-expanded', 'true');
      document.addEventListener('click', out, true); document.addEventListener('keydown', esc);
    });
    var w = el('span', { class: 'lsw ' + (cls || '') }, [b, list]);
    themeUI.push(function () {
      b.innerHTML = themeIcon(THEME);
      items.forEach(function (x) { var on = x.getAttribute('data-v') === THEME; x.className = on ? 'on' : ''; x.setAttribute('aria-checked', on ? 'true' : 'false'); });
    });
    applyTheme();
    return w;
  }
  // the same three choices side by side, in the side menu (every screen, and the only place on a phone)
  function themeRow() {
    var T = STR[LANG];
    var bs = THEMES.map(function (v) {
      return el('button', { type: 'button', class: 'btn', 'data-v': v, html: themeIcon(v), onclick: function () { setTheme(v); } }, [el('span', { text: T.themes[v] })]);
    });
    themeUI.push(function () {
      bs.forEach(function (x) { var on = x.getAttribute('data-v') === THEME; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    });
    applyTheme();
    return el('div', { class: 'lrow trow', role: 'group', 'aria-label': T.theme }, bs);
  }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  // Arabic counted nouns: 1 and 2 as words, 3–10 plural, 11–99 accusative singular, round hundreds singular
  var FORMS = {
    q: { one: 'سؤال واحد', two: 'سؤالان', few: 'أسئلة', many: 'سؤالاً', k: 'سؤال' },
    topic: { one: 'موضوع واحد', two: 'موضوعان', few: 'مواضيع', many: 'موضوعاً', k: 'موضوع' },
    ch: { one: 'فصل واحد', two: 'فصلان', few: 'فصول', many: 'فصلاً', k: 'فصل' }
  };
  function countAr(n, f) {
    f = typeof f === 'string' ? FORMS[f] : f;
    if (n === 1) return f.one; if (n === 2) return f.two;
    var r = n % 100;
    return fmt(n) + ' ' + (r >= 3 && r <= 10 ? f.few : r >= 11 ? f.many : f.k);
  }
  function fmt(x) { var s = String(x); return LANG === 'ar' ? s.replace(/[0-9]/g, function (d) { return AR.charAt(+d); }).replace(/\./g, '٫') : s; }
  // a chapter's short label: the Arabic name before its dash, or the English label a course gives it (a course can span two units)
  function chNo(M, bank, k) { return LANG === 'ar' ? bank.chapters[k].split(' — ')[0] : (M.chLabelEn && M.chLabelEn[k]) || 'Chapter ' + k; }
  function pct(x) { return fmt(Math.round(x)) + (LANG === 'ar' ? '٪' : '%'); }
  /* Course weights use two decimals and the same rounding everywhere (home, course page, GPA calculator).
     +1e-7 corrects binary rounding, e.g. 87.995 is stored as 87.99499… */
  function r2(x) { return Math.round(x * 100 + 1e-7) / 100; }
  function pct2(x) { return fmt(r2(x).toFixed(2)) + (LANG === 'ar' ? '٪' : '%'); }
  function courseMeta(h, total) { return STR[LANG].hoursAcad(h) + ' · ' + pct2(h / total * 100) + ' ' + STR[LANG].ofGpa; }
  function semMeta(n, h, total) { return STR[LANG].courses(n) + ' · ' + STR[LANG].hoursAcad(h) + ' · ' + pct2(h / total * 100) + ' ' + STR[LANG].ofGpa; }
  function pick(o, base) { return LANG === 'en' ? (UI === 'fr' && (o[base + 'fr'] || o.fr)) || o[base + 'en'] || o.en || o[base + 'ar'] || o.ar : (o[base + 'ar'] || o.ar); }

  /* ── tiny DOM helper: text only, never HTML from data ── */
  // In Arabic a middle dot beside an Arabic-Indic digit reads as a zero (١ · ٥ looks like ١٠٥), so it becomes a comma there
  function sep(v) {
    return LANG === 'ar' && typeof v === 'string' && v.indexOf('·') > -1
      ? v.replace(/([٠-٩٪])\s*·\s*/g, '$1، ').replace(/\s*·\s*([٠-٩])/g, '، $1') : v;
  }
  // an explanation's key words, marked ⟦like this⟧ in a bank, as text and <mark> nodes
  function marked(t) {
    return String(t).split(/⟦([^⟦⟧]+)⟧/).map(function (x, i) { return i % 2 ? el('mark', { text: x }) : x; }).filter(function (x) { return x !== ''; });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = sep(v);
      else if (k === 'html') n.innerHTML = v; /* static icon markup only */
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(sep(c)) : c); });
    return n;
  }
  var ICON = {
    note: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12z"/><path d="M8.5 10.5h7M8.5 13.5h4.5"/></svg>',
    user: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    fwd: '<svg aria-hidden="true" class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    back: '<svg aria-hidden="true" class="flip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    down: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    expand: '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    bank: '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8l1.5 1.5L12 7M8 14l1.5 1.5L12 13M14.5 8.5H17M14.5 14.5H17"/></svg>',
    book: '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5"/></svg>',
    caret: '<svg aria-hidden="true" class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
    clock: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>',
    redo: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5"/><path d="M20 3.5v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.7L4 15.5"/><path d="M4 20.5v-5h5"/></svg>',
    menu: '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    gpa: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11v6M8 15h2M12 15h2"/></svg>',
    cal: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
    home: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
    sun: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
    moon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z"/></svg>',
    auto: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>',
    globe: '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>',
    search: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    flag: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h12.5l-2.5 4.5 2.5 4.5H5"/></svg>',
    report: '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.1"/></svg>'
  };
  // In RTL the forward arrow points left; the .flip class mirrors these LTR-drawn chevrons.

  /* ── data ── */
  // The data files come from the browser's own copy while GitHub Pages counts it fresh (10 minutes), as the pages
  // themselves do. Asking the server again on every page is what kept «loading» on screen; an edit to a bank or to
  // the schedule now reaches a reader within 10 minutes (the home notices keep their own always-fresh address).
  var cache = {};
  function getJSON(url) {
    if (!cache[url]) cache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    return cache[url];
  }
  function courses() { return getJSON('data/courses.json'); }
  function courseBySlug(slug) {
    return courses().then(function (d) {
      var c = d.courses.filter(function (x) { return x.slug === slug; })[0];
      if (!c) throw new Error('no course');
      return { meta: c, total: d.totalHours, semesters: d.semesters };
    });
  }
  function qs(name) { return new URLSearchParams(location.search).get(name); }

  /* ── auth (Supabase) ──
     The Supabase library (220 KB) used to hold back the first paint of every page. Only the pages that need it
     at once (sign-in, password reset, send a note) still load it in their <head>. Everywhere else it loads here,
     in the background, and only when this device holds a sign-in: a signed-out reader never downloads it,
     because their progress lives on the device. */
  var cfg = window.SITE_CONFIG || {};
  var ON = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY); // accounts are switched on
  var sb = null, libP = null;
  function client() {
    if (!sb && ON && window.supabase) sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    return sb;
  }
  function lib() { // the client, loading the library first if this page did not
    if (!ON) return Promise.resolve(null);
    if (client()) return Promise.resolve(sb);
    if (!libP) libP = new Promise(function (res) {
      var s = document.createElement('script');
      s.src = 'js/supabase.umd.js'; s.async = true;
      s.onload = function () { res(client()); };
      s.onerror = function () { libP = null; res(null); };
      document.head.appendChild(s);
    });
    return libP;
  }
  // a sign-in saved on this device, under the key supabase-js uses (sb-<project>-auth-token)
  function tokenKey() { return 'sb-' + new URL(cfg.SUPABASE_URL).hostname.split('.')[0] + '-auth-token'; }
  function signedHere() {
    try { return !!localStorage.getItem(tokenKey()); } catch (e) { return false; }
  }
  // the account of that sign-in, read from it without waiting for the library
  function savedUid() {
    try { var s = JSON.parse(localStorage.getItem(tokenKey()) || 'null'); return (s && s.user && s.user.id) || null; } catch (e) { return null; }
  }
  var sessionP = (ON && (window.supabase || signedHere()) ? lib() : Promise.resolve(null)).then(function (c) {
    return c ? c.auth.getSession().then(function (r) { return r.data.session; }) : null;
  }).catch(function () { return null; });
  function user() { return sessionP.then(function (s) { return s ? s.user : null; }); }

  /* ── progress store ── */
  function localKey(course) { return 'ndu.answers.' + course; }
  function readLocal(course) { try { return JSON.parse(localStorage.getItem(localKey(course)) || '{}') || {}; } catch (e) { return {}; } }
  function writeLocal(course, map) { try { localStorage.setItem(localKey(course), JSON.stringify(map)); } catch (e) {} }

  /* A copy of the account's answers kept on this device, per account and course key, so that a page draws at once
     instead of waiting for the library and the account (that wait was the «loading» of a signed-in reader). It is
     used only while recent (15 minutes, renewed by every page that reads or saves): after a break, or work on
     another device, the page waits for the account as before. The account's copy, when it arrives, is folded into
     the same map, and the next page draws with it. Signing out deletes every copy. */
  var MIRROR_MS = 15 * 60 * 1000;
  function mKey(uid, course) { return 'ndu.m.' + uid + '.' + course; }
  function readMirror(uid, course) {
    try { var m = JSON.parse(localStorage.getItem(mKey(uid, course)) || 'null'); return m && m.a && Date.now() - m.t < MIRROR_MS ? m.a : null; } catch (e) { return null; }
  }
  function writeMirror(uid, course, map) { try { localStorage.setItem(mKey(uid, course), JSON.stringify({ t: Date.now(), a: map })); } catch (e) {} }
  function dropMirrors() {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ndu.m.') === 0) localStorage.removeItem(k); }); } catch (e) {}
  }
  function signOut() { dropMirrors(); return sb.auth.signOut().then(function () { dropMirrors(); location.href = 'index.html'; }); }

  // answers map: { [questionId]: { c: correct(bool), ch: choice(string), n: attempts, at: iso } }
  var mem = {};
  function answers(course) {
    if (mem[course]) return mem[course];
    var uid = ON && signedHere() ? savedUid() : null, mir = uid ? readMirror(uid, course) : null, who = null, got = false;
    var fresh = user().then(function (u) {
      who = u ? u.id : null;
      var local = readLocal(course);
      if (!u || !sb) return local;
      return sb.from('answers').select('question_id,choice,correct,attempts,updated_at').eq('course', course).then(function (r) {
        if (r.error) throw r.error;
        got = true;
        var map = {};
        r.data.forEach(function (row) { map[row.question_id] = { c: row.correct, ch: row.choice, n: row.attempts, at: row.updated_at }; });
        // Answers given before signing in on this device are moved into the account once.
        var up = [];
        Object.keys(local).forEach(function (id) {
          if (!map[id]) { map[id] = local[id]; up.push(row(u, course, id, local[id])); }
        });
        if (up.length) sb.from('answers').upsert(up, { onConflict: 'user_id,course,question_id' }).then(function (res) { if (!res.error) writeLocal(course, {}); });
        if (!mir) writeMirror(u.id, course, map);
        return map;
      }).catch(function () { return local; });
    });
    if (!mir) return (mem[course] = fresh);
    // drawn from the copy; the account's copy is folded in when it comes (an answer given meanwhile is kept)
    var since = Date.now(), mine = function (id) { return mir[id] && Date.parse(mir[id].at) >= since; };
    fresh.then(function (map) {
      if (who !== uid) { // signed out, or into another account, meanwhile: the copy is not theirs
        dropMirrors();
        Object.keys(mir).forEach(function (id) { delete mir[id]; });
        Object.keys(map).forEach(function (id) { mir[id] = map[id]; });
        return;
      }
      if (!got) return; // the account did not answer (no network): the copy stays as it is
      Object.keys(mir).forEach(function (id) { if (!map[id] && !mine(id)) delete mir[id]; });
      Object.keys(map).forEach(function (id) { if (!mine(id)) mir[id] = map[id]; });
      writeMirror(uid, course, mir);
    });
    return (mem[course] = Promise.resolve(mir));
  }
  function row(u, course, id, a) {
    return { user_id: u.id, course: course, question_id: +id, choice: String(a.ch), correct: !!a.c, attempts: a.n || 1, updated_at: a.at || new Date().toISOString() };
  }
  function saveAnswer(course, id, choice, correct) {
    return answers(course).then(function (map) {
      var prev = map[id];
      var a = { c: !!correct, ch: String(choice), n: (prev && prev.n ? prev.n : 0) + 1, at: new Date().toISOString() };
      map[id] = a;
      return user().then(function (u) {
        if (!u || !sb) { var l = readLocal(course); l[id] = a; writeLocal(course, l); return 'local'; }
        writeMirror(u.id, course, map);
        return sb.from('answers').upsert([row(u, course, id, a)], { onConflict: 'user_id,course,question_id' }).then(function (r) {
          if (r.error) { var l = readLocal(course); l[id] = a; writeLocal(course, l); return 'local'; }
          return 'cloud';
        });
      });
    });
  }

  /* ── mistakes review: a question you got wrong comes back until you answer it right twice in a row.
     It lives in the same answers table under the course key '<course>:r' (choice holds the streak: 0, 1 or 2),
     so it syncs across devices like the rest of your progress. ── */
  function rkey(course) { return course + ':r'; }
  function review(course) {
    return Promise.all([answers(course), answers(rkey(course))]).then(function (r) {
      var main = r[0], rev = r[1];
      function streak(id) { return rev[id] ? (+rev[id].ch || 0) : (main[id] && !main[id].c ? 0 : 2); }
      return { streak: streak, open: function (id) { return streak(id) < 2; } };
    });
  }
  // save an answer and move its review streak: a wrong answer resets it, a right one brings it a step closer to leaving the list
  function record(course, id, choice, ok) {
    return review(course).then(function (R) {
      var s = R.streak(id), jobs = [saveAnswer(course, id, choice, ok)];
      if (!ok) jobs.push(saveAnswer(rkey(course), id, '0', false));
      else if (s < 2) jobs.push(saveAnswer(rkey(course), id, String(s + 1), s + 1 >= 2));
      return Promise.all(jobs);
    });
  }

  /* ── flagged questions: a mark the student puts on a question to come back to it. Same answers table, under
     the course key '<course>:f' (choice '1' flagged, '0' not), so flags follow the account to every device. ── */
  function fkey(course) { return course + ':f'; }
  function flags(course) {
    return answers(fkey(course)).then(function (m) {
      return {
        has: function (id) { return !!(m[id] && m[id].ch === '1'); },
        ids: function () { return Object.keys(m).filter(function (id) { return m[id].ch === '1'; }).map(Number); },
        // the mark shows at once; the save follows (to the account, or this device when signed out)
        set: function (id, on) { m[id] = { c: !!on, ch: on ? '1' : '0', n: (m[id] && m[id].n) || 0, at: new Date().toISOString() }; return saveAnswer(fkey(course), id, on ? '1' : '0', !!on); }
      };
    });
  }
  /* ── the last exam simulation: one row under '<course>:x', question 1. choice holds "right/total",
     attempts counts the simulations taken, updated_at says when. ── */
  function xkey(course) { return course + ':x'; }
  function saveExam(course, right, total) { return saveAnswer(xkey(course), 1, right + '/' + total, right / total >= 0.8); }
  function lastExam(course) {
    return answers(xkey(course)).then(function (m) {
      var a = m[1];
      if (!a || !/^\d+\/\d+$/.test(a.ch)) return null;
      var p = a.ch.split('/');
      return { right: +p[0], total: +p[1], at: a.at, n: a.n || 1 };
    });
  }

  /* ── stats from a bank + answers ── */
  function stats(bank, map) {
    var c = bank.questions.length ? bank : null;
    var bySec = {}, byCh = {};
    bank.sections.forEach(function (s) { bySec[s.id] = { sec: s, total: 0, done: 0, right: 0, last: null }; });
    Object.keys(bank.chapters).forEach(function (k) { byCh[k] = { ch: +k, total: 0, done: 0, right: 0, topics: 0, topicsDone: 0 }; });
    var done = 0, right = 0, lastAt = '', lastSec = null;
    bank.questions.forEach(function (q) {
      var S = bySec[q.s], C = byCh[S.sec.ch];
      S.total++; C.total++;
      var a = map[q.id];
      if (a) {
        S.done++; C.done++; done++;
        if (a.c) { S.right++; C.right++; right++; }
        if (a.at > lastAt) { lastAt = a.at; lastSec = q.s; }
      }
    });
    bank.sections.forEach(function (s) {
      var C = byCh[s.ch]; C.topics++;
      if (bySec[s.id].done === bySec[s.id].total) C.topicsDone++;
    });
    var topicsDone = bank.sections.filter(function (s) { return bySec[s.id].done === bySec[s.id].total; }).length;
    var inProg = bank.sections.filter(function (s) { var x = bySec[s.id]; return x.done > 0 && x.done < x.total; }).length;
    return { total: bank.questions.length, done: done, right: right, bySec: bySec, byCh: byCh, topicsDone: topicsDone, inProg: inProg, lastSec: lastSec, hasBank: !!c };
  }

  /* ── header & footer ── */
  function header(active) {
    var top = document.getElementById('top');
    if (!top) return;
    var nav = el('nav', { class: 'nav', 'aria-label': LANG === 'ar' ? 'الحساب واللغة' : 'Account and language' }, [
      langPick('hm'),
      themePick('tsw'),
      el('a', { href: 'search.html', class: 'nbtn ghost icon' + (active === 'search' ? ' on' : ''), 'aria-label': t('search'), title: t('search'), 'aria-current': active === 'search' ? 'page' : null, html: ICON.search }),
      el('a', { href: 'progress.html', class: 'nbtn' + (active === 'progress' ? ' on' : ''), 'aria-current': active === 'progress' ? 'page' : null, html: ICON.user }, [t('progress')])
    ]);
    var here = (location.pathname.split('/').pop() || 'index.html') + location.search;
    var acct = el('a', { href: 'login.html' + (active === 'login' ? '' : '?next=' + encodeURIComponent(here)), class: 'nbtn ghost hm' + (active === 'login' ? ' on' : ''), text: t('signIn') });
    if (ON) nav.appendChild(acct); // the sign-in button only shows once accounts are switched on
    user().then(function (u) {
      if (u) {
        var b = el('button', { type: 'button', class: 'nbtn ghost hm', text: t('signOut'), onclick: signOut });
        nav.replaceChild(b, acct);
      }
    });
    top.className = 'top';
    var mbtn = el('button', { type: 'button', class: 'nbtn icon mbtn', 'aria-label': t('menu'), title: t('menu'), 'aria-expanded': 'false', 'aria-controls': 'ndu-menu', html: ICON.menu });
    top.appendChild(el('div', { class: 'wrap' }, [
      el('div', { class: 'tlead' }, [mbtn, el('a', { href: 'index.html', class: 'brand' }, [
        el('img', { src: 'assets/img/lockup-white.webp', alt: t('uni'), width: '145', height: '42' }),
        el('span', { class: 'sep', 'aria-hidden': 'true' }),
        el('span', { class: 'names' }, [el('span', { class: 't1', text: t('site') }), el('span', { class: 't2', text: t('program') })])
      ])]),
      nav
    ]));
    menu(mbtn, active);
  }
  /* ── the ☰ menu: a side panel with every course and tool, on every page ── */
  function menu(btn, active) {
    var A = LANG === 'ar', cur = (active === 'course' || active === 'quiz') ? (qs('c') || 'od') : null;
    function link(href, icon, label, on) { return el('a', { href: href, class: 'mlink' + (on ? ' on' : ''), 'aria-current': on ? 'page' : null, html: icon || '' }, [el('span', { text: label })]); }
    var crs = el('div', { class: 'mlist' });
    // a heading that opens and closes its list: tap once to show, again to hide
    function group(label, list, open, count) {
      var n = el('span', { class: 'mcount' });
      var d = el('details', { class: 'mgroup', open: open || null }, [
        el('summary', null, [el('span', { text: label }), count ? n : null, el('span', { class: 'mcar', html: ICON.caret })]),
        list
      ]);
      if (count) new MutationObserver(function () { n.textContent = fmt(list.children.length); }).observe(list, { childList: true });
      return d;
    }
    var panel = el('div', { class: 'mpanel', id: 'ndu-menu', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('menu'), tabindex: '-1' }, [
      el('div', { class: 'mhead' }, [
        el('span', { class: 'names' }, [el('b', { text: t('site') }), el('span', { text: t('program') })]),
        el('button', { type: 'button', class: 'mclose', 'aria-label': A ? 'إغلاق القائمة' : 'Close the menu', html: ICON.close, onclick: close })
      ]),
      el('nav', { class: 'mbody', 'aria-label': t('menu') }, [
        link('index.html', ICON.home, t('home'), active === 'home'),
        link('search.html', ICON.search, t('search'), active === 'search'),
        group(A ? 'المقررات' : 'Courses', crs, !!cur, true),
        group(A ? 'الأدوات' : 'Tools', el('div', { class: 'mlist' }, [
          link('schedule.html', ICON.clock, A ? 'جدول الأسبوع' : 'This week\'s classes', active === 'schedule'),
          link('plan.html', ICON.cal, A ? 'الخطة الأكاديمية والتقويم' : 'Academic plan and calendar', active === 'plan'),
          link('gpa.html', ICON.gpa, A ? 'حاسبة المعدل' : 'GPA calculator', active === 'gpa'),
          link('handbook.html', ICON.book, A ? 'دليل الدارس' : 'Student handbook', active === 'handbook'),
          link('progress.html', ICON.user, t('progress'), active === 'progress'),
          link('feedback.html', ICON.note, A ? 'أرسل ملاحظة' : 'Send a note', active === 'feedback')
        ]), true)
      ]),
      el('div', { class: 'mfoot' }, [
        themeRow(),
        langRow(),
        ON ? el('a', { class: 'btn pri macct', href: 'login.html', text: t('signIn') }) : null
      ])
    ]);
    var shade = el('div', { class: 'mshade', onclick: close });
    var box = el('div', { class: 'mwrap', hidden: true }, [shade, panel]);
    document.body.appendChild(box);
    courses().then(function (d) {
      d.courses.filter(function (c) { return c.slug; }).forEach(function (c) {
        crs.appendChild(el('a', { href: 'course.html?c=' + c.slug, class: 'mcourse' + (c.slug === cur ? ' on' : ''), 'aria-current': c.slug === cur ? 'page' : null }, [
          el('span', { class: 'dot', 'aria-hidden': 'true' }), el('span', { text: A ? c.ar : c.en })
        ]));
      });
    });
    user().then(function (u) {
      var a = panel.querySelector('.macct'); if (!u || !a) return;
      a.replaceWith(el('button', { type: 'button', class: 'btn', text: t('signOut'), onclick: signOut }));
    });
    function key(e) { if (e.key === 'Escape') close(); }
    function open() { box.hidden = false; document.documentElement.classList.add('mopen'); btn.setAttribute('aria-expanded', 'true'); requestAnimationFrame(function () { box.classList.add('in'); panel.focus(); }); document.addEventListener('keydown', key); }
    function close() { box.classList.remove('in'); document.documentElement.classList.remove('mopen'); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', key); setTimeout(function () { box.hidden = true; }, 220); btn.focus(); }
    btn.addEventListener('click', open);
  }
  // the author's name; its last word never breaks across two lines (a line could break at the hyphen of Al-Huraish)
  function authorEl(tag, cls) {
    var s = t('authorName'), i = s.lastIndexOf(' ');
    return el(tag, { class: cls }, [el('span', null, [s.slice(0, i + 1), el('span', { class: 'nw', translate: 'no', text: s.slice(i + 1) })])]);
  }
  // the footer of every page: who prepared the site, then «about the site» (what it is, what it rests on, where to send a note)
  function footer() {
    var f = document.getElementById('foot');
    if (!f) return;
    f.className = 'foot';
    var fb = /(^|\/)feedback\.html$/.test(location.pathname);
    f.appendChild(el('div', { class: 'wrap' }, [
      el('div', { class: 'by' }, [
        el('img', { src: 'assets/img/crest-color.webp', alt: '', 'aria-hidden': 'true', width: '36', height: '38' }),
        el('div', null, [el('div', { class: 'l', text: t('preparedBy') }), authorEl('div', 'n'), el('div', { class: 'c', text: t('cohort') })])
      ]),
      el('div', { class: 'fabout' }, [
        el('div', { class: 'l', text: t('aboutH') }),
        el('p', null, [t('disclaimer'), ' ', t('about'), ' ', t('fbAsk'), ' ',
          el('a', { href: 'feedback.html', 'aria-current': fb ? 'page' : null, text: t('fbLink') }), '.'])
      ])
    ]));
  }
  function localNote(container) {
    user().then(function (u) {
      if (u) return;
      container.appendChild(el('p', { class: 'note-local', text: ON ? t('localNote') : t('localMode') }));
    });
  }


  /* ── downloads on iPhone and iPad ──
     Safari on iOS (and every iOS browser, which all run on WebKit) opens a PDF in its viewer even when the
     link says download, so «Download» looked exactly like «View». On iOS a tap on any <a download> now fetches
     the file and hands it to the system share sheet, which offers «Save to Files» (and AirDrop, WhatsApp…).
     If the share sheet refuses because the fetch outlived the tap, the button turns into «Tap to save» and the
     next tap opens it at once from the file already in memory. Where sharing files is not supported (old iOS,
     some in-app browsers) the link behaves as before. Android and computers are not touched: they honour download. */
  var IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var DLS = {
    ar: { prep: 'جارٍ تجهيز الملف…', ready: 'اضغط للحفظ' },
    en: { prep: 'Preparing the file…', ready: 'Tap to save' }
  };
  var dlGot = {}, dlRun = {};
  function dlName(a) {
    var u = new URL(a.href, location.href), base = decodeURIComponent(u.pathname.split('/').pop() || 'file');
    var ext = (base.match(/\.[a-z0-9]+$/i) || [''])[0], nm = a.getAttribute('data-name');
    return nm ? nm.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + ext : base;
  }
  function dlFetch(a) {
    var url = a.href;
    if (!dlRun[url]) dlRun[url] = fetch(url).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.blob();
    }).then(function (b) {
      var nm = dlName(a), type = b.type || (/\.pdf$/i.test(nm) ? 'application/pdf' : /\.png$/i.test(nm) ? 'image/png' : 'application/octet-stream');
      return (dlGot[url] = new File([b], nm, { type: type }));
    }).catch(function (e) { delete dlRun[url]; throw e; });
    return dlRun[url];
  }
  function dlLabel(a, txt) {
    var tn = null;
    for (var i = a.childNodes.length - 1; i >= 0; i--) if (a.childNodes[i].nodeType === 3) { tn = a.childNodes[i]; break; }
    if (!a.hasAttribute('data-label')) a.setAttribute('data-label', tn ? tn.nodeValue : a.textContent);
    if (txt == null) txt = a.getAttribute('data-label');
    if (tn) tn.nodeValue = txt; else a.appendChild(document.createTextNode(txt));
  }
  function dlReset(a) { a.removeAttribute('aria-busy'); a.classList.remove('dl-wait', 'dl-ready'); if (a.hasAttribute('data-label')) dlLabel(a, null); }
  function dlShare(a, f) {
    return navigator.share({ files: [f] }).then(function () { dlReset(a); }, function (e) {
      if (e && e.name === 'NotAllowedError') { a.removeAttribute('aria-busy'); a.classList.remove('dl-wait'); a.classList.add('dl-ready'); dlLabel(a, DLS[LANG].ready); }
      else dlReset(a); // AbortError: the reader closed the sheet
    });
  }
  function canShareFile(f) {
    try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })); } catch (e) { return false; }
  }
  if (IOS && window.fetch && window.File && navigator.share && navigator.canShare) {
    // start fetching as the finger lands, so the file is often ready before the tap ends
    document.addEventListener('pointerdown', function (e) {
      var a = e.target.closest && e.target.closest('a[download]');
      if (a && new URL(a.href, location.href).origin === location.origin) dlFetch(a).catch(function () {});
    }, true);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[download]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey) return;
      if (new URL(a.href, location.href).origin !== location.origin) return;
      var url = a.href, f = dlGot[url];
      if (f) { // already in memory: share inside this tap
        if (!canShareFile(f)) return; // let the link open as before
        e.preventDefault(); dlShare(a, f); return;
      }
      e.preventDefault();
      if (a.getAttribute('aria-busy') === 'true') return;
      a.setAttribute('aria-busy', 'true'); a.classList.add('dl-wait'); dlLabel(a, DLS[LANG].prep);
      dlFetch(a).then(function (f) {
        if (!canShareFile(f)) { dlReset(a); location.href = url; return; }
        return dlShare(a, f);
      }).catch(function () { dlReset(a); location.href = url; });
    });
  }

  window.NDU = {
    LANG: LANG, UI: UI, gloss: gloss, tx: tx, secT: secT, refLat: refLat, t: t, fmt: fmt, countAr: countAr, chNo: chNo, marked: marked, pct: pct, r2: r2, pct2: pct2, courseMeta: courseMeta, semMeta: semMeta, pick: pick, el: el, ICON: ICON, qs: qs,
    getJSON: getJSON, courses: courses, courseBySlug: courseBySlug,
    sb: function () { return sb; }, lib: lib, user: user, answers: answers, saveAnswer: saveAnswer, review: review, record: record, stats: stats,
    flags: flags, saveExam: saveExam, lastExam: lastExam,
    header: header, footer: footer, localNote: localNote, authorEl: authorEl
  };
  document.addEventListener('DOMContentLoaded', function () { footer(); });
})();
