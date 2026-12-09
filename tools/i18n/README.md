# Site languages (AR / EN / FR)

- Arabic and English are written in each page's code (`ar ? '…' : '…'`).
- French is not written in the pages. `js/i18n-fr.js` turns every English text into French in the browser.
  It is built from `fr.json` (English → French lines) and `engine.js`:

      python3 tools/i18n/build.py      # run from the repository root

- Numbers, dates, course names and grade names are filled in automatically, so a line like
  `"{0} questions": "{0} questions"` serves every number.
- A new English text with no French line stays English on the French site. Add its line to `fr.json` and rebuild.
- Bank section titles carry `en` and `fr` fields (source: `sections.tsv`). The weekly schedule has an
  `i18n` block in `data/schedule.json`: each new Arabic topic, lecturer, hall or note needs its English and French line there.
- Course content (questions, PDFs, the handbook text) stays Arabic in every language by the author's decision.
