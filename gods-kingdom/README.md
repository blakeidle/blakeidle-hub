# God's Kingdom: Universal Bible & Visual Learning (first draft)

One static app. Open `index.html` in a browser (internet needed once for Bootstrap 5.3.3 and Font Awesome 6.5.2 Free from cdnjs).

- `index.html`, `css/app.css`, `js/app.js`: the app (Learn by seeing, Common threads map, Read, Add a text).
- `data/traditions.json`, `data/themes.json`, `data/passages.json`: canonical data. `js/data.js` is an embedded copy so the app also works when opened as a local file.
- `tools/build_data.py`: rebuilds the data from the public-domain sources (needs `src/` downloads; not needed to run the app).

Every quote is extracted verbatim from: eBible.org (KJV, WEB), Sefaria (JPS 1917), Quran.com API (Pickthall 1930), Project Gutenberg #2388 (Arnold), #2017 (Muller), #216 (Legge). Public-domain notes are in the app (Read > "Translations used").
organized by Concepts
