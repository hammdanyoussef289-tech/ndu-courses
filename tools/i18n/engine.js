/* French for the site's interface. Pages are built in English (their left-to-right branch) and this file
   turns every English text into French before it is painted: text nodes, placeholders, titles, aria-labels
   and the tab title. Course content in Arabic is never touched.
   How a text is looked up: numbers, Arabic runs, quoted search words and English day and month names are
   replaced by {0}, {1}… and the result is looked up in FR below; a text that is not there is split at
   " · ", " — ", ": " and looked up piece by piece. A text with no French stays English (add its line here).
   Loaded by js/app.js only when the reader chose Français. */
(function () {
  'use strict';
  var FR = window.NDU_FR || {};
  var DAYS = { Sunday: 'dimanche', Monday: 'lundi', Tuesday: 'mardi', Wednesday: 'mercredi', Thursday: 'jeudi', Friday: 'vendredi', Saturday: 'samedi' };
  var MONTHS = { January: 'janvier', February: 'février', March: 'mars', April: 'avril', May: 'mai', June: 'juin', July: 'juillet', August: 'août', September: 'septembre', October: 'octobre', November: 'novembre', December: 'décembre' };
  // course names and grade names are looked up on their own, so one line serves every course and grade
  var NAMES = {
    'Scientific Research': 'Recherche scientifique', 'Military Leadership': 'Leadership militaire', 'General Studies': 'Études générales',
    'Theories of War': 'Théories de la guerre', 'Strategy and Military Doctrine': 'Stratégie et doctrine militaire',
    'Defense Management': 'Gestion de la défense', 'Defence Management': 'Gestion de la défense',
    'Operational Art and Design': 'Art opératif et design opérationnel', 'Military Capabilities in Joint Operations': 'Capacités militaires dans les opérations interarmées',
    'Joint Counterinsurgency': 'Contre-insurrection interarmées', 'Joint Operations Planning': 'Planification des opérations interarmées',
    'Final Exercise': 'Exercice final', 'Graduation Research': 'Mémoire de fin d\u2019études', 'Creed, Jurisprudence and Conduct': 'Croyance, jurisprudence et conduite'
  };
  var GRADES = {
    'Excellent, high': 'Excellent, haut', 'Excellent, low': 'Excellent, bas', 'Excellent': 'Excellent',
    'Very good, high': 'Très bien, haut', 'Very good, low': 'Très bien, bas', 'Very good': 'Très bien',
    'Good, high': 'Bien, haut', 'Good, low': 'Bien, bas', 'Good': 'Bien', 'Pass': 'Passable', 'Fail': 'Échec'
  };
  function alt(o) { return Object.keys(o).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'); }
  var GRADE_RE = '\\b(?:A|B|C)[+\u2212]? (?:' + alt(GRADES) + ')(?![a-z])|\\bD Pass\\b|\\bF Fail\\b';
  var TOK = new RegExp([
    '\\b(?:' + alt(NAMES) + ')(?![a-z])', GRADE_RE,
    '“[^”]*”', '«[^»]*»',
    '[\\u0600-\\u06FF\\u0750-\\u077F](?:[\\u0600-\\u06FF\\u0750-\\u077F\\u064B-\\u065F\\s\\u200c-\\u200f\\u2066-\\u2069().،؛:/\\-–]*[\\u0600-\\u06FF\\u0750-\\u077F)])?',
    '\\d+(?:[.,:/]\\d+)*',
    '\\b(?:' + Object.keys(DAYS).concat(Object.keys(MONTHS)).join('|') + ')\\b'
  ].join('|'), 'g');
  var NBSP = '\u202F';
  function num(t) {
    if (/^\d{1,3}(,\d{3})+$/.test(t)) return t.replace(/,/g, NBSP);
    if (/^\d+\.\d+$/.test(t)) return t.replace('.', ',');
    return t;
  }
  function tok(t) {
    if (NAMES[t]) return NAMES[t];
    var g = /^([A-F][+\u2212]?) (.+)$/.exec(t);
    if (g && GRADES[g[2]]) return g[1] + ' ' + GRADES[g[2]];
    return DAYS[t] || MONTHS[t] || (/^\d/.test(t) ? num(t) : t);
  }
  var miss = window.__frMiss = window.__frMiss || {};
  // null: nothing to translate (codes, grades, Arabic); undefined: no French yet (its key is noted in __frMiss)
  function look(s) {
    var toks = [];
    var k = s.replace(TOK, function (m) { toks.push(m); return '{' + (toks.length - 1) + '}'; });
    var v = FR[k];
    if (v == null) {
      if (!/[a-z]/.test(k.replace(/\{\d+\}/g, ''))) {
        // only placeholders and codes: translate the pieces (a course name, a date) and keep the rest
        var o = k.replace(/\{(\d+)\}/g, function (m, i) { return tok(toks[+i]); });
        o = o.replace(/ AH\b/g, '\u00A0H');
        return o === s ? null : o;
      }
      look.k = k; return undefined;
    }
    return v.replace(/\{(\d+)\}/g, function (m, i) { return tok(toks[+i]); });
  }
  var SEP = /( · | — | – |: |; )/;
  // a text with no words, such as 14.89% or 2,291: French figures (14,89 %, 2 291); Arabic text is left alone
  function bare(s) { return /[\u0600-\u06FF]/.test(s) ? s : s.replace(/\d+(?:[.,]\d+)+/g, num).replace(/(\d)%/g, '$1\u202F%'); }
  var made = new Set(); // texts this file wrote, so a French text is never looked up again
  function tr(s) {
    if (made.has(s)) return s;
    var r0 = tr0(s);
    if (r0 !== s) made.add(r0);
    return r0;
  }
  function tr0(s) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
    if (/^\d+ [a-zà-ÿ'’ -]+ \d+ AH$/.test(core)) return m[1] + core.replace(/ AH$/, '\u00A0H') + m[3]; // a Hijri date already in French
    if (!core) return s;
    if (!/[A-Za-z]/.test(core)) return bare(s);
    var r = look(core);
    if (r === null) return s;
    if (r === undefined) {
      var parts = core.split(SEP);
      if (parts.length > 1) {
        var any = false;
        r = parts.map(function (p, i) {
          if (i % 2) return p === ': ' ? '\u00A0: ' : p === '; ' ? '\u00A0; ' : p;
          if (!/[A-Za-z]/.test(p)) { var y = bare(p); if (y !== p) any = true; return y; }
          var x = look(p.trim());
          if (x === null) return p;
          if (x === undefined) { miss[look.k] = (miss[look.k] || 0) + 1; return p; }
          any = true; return x;
        }).join('');
        if (!any) return s;
      } else { miss[look.k] = (miss[look.k] || 0) + 1; return s; }
    }
    if (/^[a-zà-ÿ]/.test(r) && /^[A-Z]/.test(core)) r = r.charAt(0).toUpperCase() + r.slice(1);
    return m[1] + r + m[3];
  }
  var done = new WeakMap();
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  function text(n) {
    var p = n.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && (p.closest('[translate="no"]') || (p.closest('[lang]') || {}).lang === 'ar'))) return;
    var v = n.nodeValue;
    if (done.get(n) === v) return;
    var o = tr(v);
    done.set(n, o);
    if (o !== v) n.nodeValue = o;
  }
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function attrs(e) {
    if (e.closest && e.closest('[translate="no"]')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = e.getAttribute(ATTRS[i]);
      if (a && /[A-Za-z]/.test(a)) { var o = tr(a); if (o !== a) e.setAttribute(ATTRS[i], o); }
    }
  }
  function walk(root) {
    if (root.isConnected === false) return; // taken off the page again before its turn came (a quiz measures its fullest state this way)
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    attrs(root);
    var w = document.createTreeWalker(root, 5, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) text(n); else attrs(n); }
  }
  new MutationObserver(function (recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.type === 'childList') for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
      else if (r.type === 'characterData') text(r.target);
      else if (r.type === 'attributes') attrs(r.target);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  window.NDU_FR_tr = tr;
})();
