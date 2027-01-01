#!/usr/bin/env python3
"""Shared source registry for the hub Sources counts feature.

Counts, for every source, how many of the counted Pages cite it. The counted Pages are
the 14 public Pages listed on hub.blakeidle.com plus the private "Universal ONE Metric" Page.

Usage:
  python3 build_sources.py --sources-dir DIR [--out sources.json]

DIR holds one saved copy of each Page's source, named <page-key>.canvas.tsx (see PAGES).
A listed source is kept only if its evidence string is still present in that Page, so a
source removed from a Page drops out of the counts when the registry is rebuilt.
"""
import argparse, json, os, re, sys

PAGES = [
    # key, title, canvas_id, public url (None = private)
    ("open-gaps", "Open gaps — where we need help", "c7b528ca-18f1-4f33-9663-7dedee635593", "https://open-gaps-where-we-need-help-vgt6.pages.grok.bot/"),
    ("aprt-bi", "APRT (bi)", "aaa8c7fb-915c-43cb-955a-ed39c51d06fb", "https://aprt-v0-1-interactive-explorer-and-3-udvc.pages.grok.bot/"),
    ("amendment-impact", "Amendment Impact spec", "fac168f6-7fc7-490b-a475-625b58cd1a7f", "https://amendment-impact-spec-and-scoring-model-kxut.pages.grok.bot/"),
    ("lpt-aprt", "LPT + APRT", "5f0a7ad1-d125-4a02-950f-b677c7974951", "https://lpt-plus-aprt-rework-stress-test-skas.pages.grok.bot/"),
    ("spark-unity", "Spark: Unity E (1.1)", "54a567be-6e59-4578-933a-8a134f863275", "https://spark-unity-economy-model-beta-qylv.pages.grok.bot/"),
    ("spark-two-branches", "Spark: two branches, one difference, one invariant", "eff8b4de-0408-4183-98d8-63b399dd6c1b", "https://spark-two-branches-one-difference-one-wyrn.pages.grok.bot/"),
    ("act-react", "Act - React", "9e073b4f-2c92-494e-bc5e-00016f67e7d6", "https://actions-nudge-prototype-7767.pages.grok.bot/"),
    ("concept-impact", "Concept Impact (earlier Page)", "488c2d1e-29a5-4da1-b9fb-4731f302d051", "https://concept-impact-map-vswr.pages.grok.bot/"),
    ("polymarket", "Polymarket / Kalshi BTC Case — Evidence Archive", "f551d443-fb8c-49be-974c-6d2dbc5c6acc", "https://polymarket-kalshi-btc-case-evidence-2dig.pages.grok.bot/"),
    ("one-fraction", "One fraction, four lenses", "8da065cd-d0ea-46b4-8517-210a9ff0e5a2", "https://one-fraction-four-lenses-reading-tu-pi-e-wrje.pages.grok.bot/"),
    ("distance", "Distance", "1fd4bba7-a08c-4e41-b766-22ba767f139f", "https://what-still-holds-at-any-distance-xpu4.pages.grok.bot/"),
    ("bot-lines", "Bot Lines", "43ce7f03-c48f-4b5a-9ea7-6fdb49b1ee3c", "https://bot-team-lineage-nov-5-14-2026-dohq.pages.grok.bot/"),
    ("build-for-everyone", "Build for everyone", "69335725-9da0-48ac-894a-994882cb6416", "https://blake-idle-wiki-draft-v2-qczg.pages.grok.bot/"),
    ("hydrogen", "Hydrogen to Einsteinium", "284b329e-14d4-47e5-936e-e01723cba98a", "https://hydrogen-to-einsteinium-ytur.pages.cursorusercontent.com/"),
    ("universal", "Universal ONE Metric (private)", "5255696d-858e-4d21-82ba-a65357b443e9", None),
]

# Source catalog: id -> (title, url or None). Internal working files have no public URL.
CATALOG = {
    "aprt-v0-1": ("APRT v0.1 frozen specification and engine (spec_v0.1.json)", None),
    "spark-card": ("Spark card (spark-pre-v0.1)", None),
    "lpt-card": ("LPT card (Landscape-Pattern Theory)", None),
    "amendment-impact-spec": ("Amendment Impact spec (spec v0.1 / v0.3)", None),
    "concepts-report": ("LPT + APRT concepts report (concepts/REPORT.md)", None),
    "healthcheck-24h": ("Healthcheck 24h data (healthcheck-24h.json)", None),
    "uci-german-credit": ("UCI Statlog German Credit dataset", "https://archive.ics.uci.edu/ml/machine-learning-databases/statlog/german/"),
    "lpt-research-paper": ("Landscape-Pattern Theory research paper (LPT §2.1, §2.2)", None),
    "aprt-v0-2-draft": ("APRT v0.2 draft (reference only)", None),
    "versions-md": ("Engine order and version registry (precision/VERSIONS.md)", None),
    "plate-07": ("Amendment, Plate 07", "https://juniper-brave-fern-river.grok.me/"),
    "amendment-links": ("Amendment links list (amendment-links/LINKS.md)", None),
    "concept-graph-concepts": ("Purée's concept graph (concept-graph/concepts.json)", None),
    "concept-graph-clean": ("Cleaned concept graph (concept-graph/graph_clean.json)", None),
    "concept-graph-parse-report": ("Concept graph parse report (concept-graph/parse_report.md)", None),
    "google-trends": ("Google Trends (interest over time and Trending now)", "https://trends.google.com/trending/rss?geo=US"),
    "google-trends-help": ("Google Trends Help: FAQ about Google Trends data", "https://support.google.com/trends/answer/4365533"),
    "nasa-power": ("NASA POWER hourly point API", "https://power.larc.nasa.gov/"),
    "open-meteo": ("Open-Meteo forecast API", "https://open-meteo.com/"),
    "nws-alerts": ("NWS alerts API (api.weather.gov)", "https://api.weather.gov/alerts"),
    "census-2020-metro": ("US Census Bureau 2020 metropolitan statistical area populations", None),
    "brilliant-leagues": ("Brilliant Help: What are Leagues and leaderboards?", "https://brilliant.org/help/features/what-are-leagues-and-leaderboards/"),
    "pm-final-findings": ("Final Findings — Polymarket / Kalshi BTC (case file)", None),
    "pm-dispute-letter": ("Oct 3 1H settlement dispute letter (case file)", None),
    "pm-tape-check": ("BTC tape check (case file)", None),
    "pm-regulator-draft": ("Regulator submission draft two (case file)", None),
    "pm-solution": ("Proposed solution statement (case file)", None),
    "pm-distance-pdf": ("Distance correlations page (case file, PDF)", None),
    "pm-memory": ("MEMORY.md (case file)", None),
    "pm-soul": ("SOUL.md (case file)", None),
    "codata-planck": ("CODATA 2018/2022 Planck constants (NIST)", None),
    "compendium": ("God's Compendium {t}: Universal 'One' Metric (draft, Dec 12, 2026)", None),
    "nyu-margins": ("Operating and Net Margins by Industry (U.S., EBITDA/Sales), NYU Stern — Aswath Damodaran", "https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html"),
    "gics": ("GICS: Global Industry Classification Standard, S&P Dow Jones Indices", "https://www.spglobal.com/spdji/en/landing/topic/gics/"),
    "nasdaq-10k": ("Nasdaq, Inc. 2025 Form 10-K (listing counts)", "https://www.stocktitan.net/sec-filings/NDAQ/10-k.html"),
    "ftse-russell": ("Russell U.S. Indexes construction and methodology, FTSE Russell / LSEG", "https://www.lseg.com/content/dam/ftse-russell/en_us/documents/other/ftse-russell-us-indexes-methodology-overview-cut-sheet.pdf"),
    "sec-reg-g": ("Conditions for Use of Non-GAAP Financial Measures (Regulation G), U.S. SEC", "https://www.sec.gov/rules-regulations/2003/03/conditions-use-non-gaap-financial-measures"),
    "csbs-compliance": ("Too Small to Scale: community bank compliance costs, CSBS", "https://www.csbs.org/too-small-scale-what-10-years-data-say-about-community-bank-compliance-costs"),
    "aba-cecl": ("CECL's True Costs Come Into Focus, ABA Banking Journal", "https://bankingjournal.aba.com/2026/04/cecls-true-costs-come-into-focus/"),
    "hu-cecl-ssrn": ("The Real Effects of CECL on Banks' Small Business Lending (Xiaoyu Hu), SSRN", "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4934238"),
    "fasb-asu-2025-05": ("FASB ASU 2025-05: Credit losses practical expedient for private companies", "https://storage.fasb.org/ASU%202025-05.pdf"),
    "pwc-fasb-dates": ("Effective dates of FASB standards, PwC", "https://www.pwc.com/us/en/cfodirect/issues/accounting-reporting/effective-dates-new-fasb-guidance.jhtml"),
    "fasb-pir-842": ("FASB post-implementation review, Topic 842 leases (private company survey)", "https://storage.fasb.org/PCC%20Topic%204%20Leases%20Appendix%20C%20FASB%20PIR%20Nonpublic%20Entity%20Preparer%20Cost%20Survey%20Questions.pdf"),
}

SU = "spark-unity"
SPARK_UNITY_LINKS = [
    ("UN WPP 2024 population with projections (via Our World in Data)", "https://ourworldindata.org/grapher/population-with-un-projections"),
    ("Population by country 2026 (Worldometer)", "https://www.worldometers.info/world-population/population-by-country/"),
    ("Continents: population and area (Worldometer)", "https://www.worldometers.info/geography/7-continents/"),
    ("World Bank: population, total (WDI)", "https://data.worldbank.org/indicator/SP.POP.TOTL"),
    ("World Bank: land area", "https://data.worldbank.org/indicator/AG.LND.TOTL.K2"),
    ("World Bank population projections, world 2026 (API)", "https://api.worldbank.org/v2/country/WLD/indicator/SP.POP.TOTL?source=40&date=2026&format=json"),
    ("CIA World Factbook data (JSON mirror)", "https://github.com/factbook/factbook.json"),
    ("Census Vintage 2025 city and town estimates", "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/cities/totals/sub-est2025.csv"),
    ("Census Vintage 2025 metro estimates", "https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/metro/totals/cbsa-est2025-alldata.csv"),
    ("Census Gazetteer files (land area)", "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html"),
    ("IMF World Economic Outlook, October 2026", "https://www.imf.org/en/publications/weo/issues/2026/10/13/world-economic-outlook-october-2026"),
    ("IMF WEO 2026 GDP table (StatisticsTimes)", "https://statisticstimes.com/economy/gdp-indicators-2026.php"),
    ("World broad money, 159 economies (M2 Index)", "https://m2index.com/"),
    ("How much money is in the world (money2069.org)", "https://money2069.org/how-much-money-is-in-the-world"),
    ("US and global M2 (StreetStats)", "https://streetstats.finance/liquidity/money"),
    ("IIF Global Debt Monitor", "https://www.iif.com/publications/publications-filter?c=Global+Debt+Monitor"),
    ("UBS Global Wealth Report 2026", "https://www.ubs.com/global/en/media/display-page-ndp/en-20260630-gwr-2026.html"),
    ("ECB reference rates, 2000–2026 (Frankfurter API)", "https://api.frankfurter.app/2000-11-01..2026-11-20?from=USD"),
    ("Household Food Security in the United States in 2024 (USDA ERS, ERR-358)", "http://www.ers.usda.gov/publications/113622"),
    ("NAEP 2024 Reading results, grades 4 and 8", "https://www.nationsreportcard.gov/reports/reading/2024/g4_8/"),
    ("Low-Performing Students Fall Farther Behind the Pack (Education Next)", "https://www.educationnext.org/low-performing-students-fall-farther-behind-the-pack-naep-reading-achievement-levels/"),
    ("Poverty in States and Metropolitan Areas: 2024 (Census ACSBR-026)", "https://www.census.gov/library/publications/2025/acs/acsbr-026.html"),
    ("Census ACS 2024 1-year, table B08201: household size by vehicles available", "https://data.census.gov/table?q=B08201"),
    ("US youth sports participation (Project Play, May 2026)", "https://projectplay.org/news/us-youth-sports-participation-increased-to-58-in-pursuit-of-63-by-2030"),
    ("Ethiopian Statistical Service: Population Projection 2026", "https://ess.gov.et/download/population-projection-by-sex-area-and-density-2026/"),
    ("HRSA health workforce projections (Dec 2026)", "https://bhw.hrsa.gov/data-research/projecting-health-workforce-supply-demand"),
    ("US Census Bureau International Database, November 2026 release", "https://www.census.gov/data-tools/demo/data/idb/dataset/idbzip.zip"),
    ("UN Statistics Division M49 country codes", "https://unstats.un.org/unsd/methodology/m49/overview/"),
    ("PRB 2026 World Population Data Sheet", "https://wpds.prb.org/2026"),
    ("IMF WEO population, Ethiopia (via CEIC)", "https://www.ceicdata.com/en/indicator/ethiopia/forecast-population"),
    ("Cornell PAD, New York State projections 2022–2050", "https://pad.human.cornell.edu/state_projections/datatools.cfm"),
    ("Cornell PAD, New York county projections 2022–2050", "https://pad.human.cornell.edu/counties/proj26pages/dataexplorer.cfm"),
    ("2020 Census redistricting data (PL 94-171), New York and New Jersey", "https://www2.census.gov/programs-surveys/decennial/2020/data/01-Redistricting_File--PL_94-171/"),
    ("Census ACS 2020–2024 5-year, table B01003 total population", "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/"),
    ("NYC Planning, New York City's Population Estimates and Trends, July 2026", "https://s-media.nyc.gov/agencies/dcp/assets/files/pdf/data-tools/population/population-estimates/new-york-city-population-estimates-and-trends-july-2026.pdf"),
    ("Population by continent 2026 (World Population Review)", "https://worldpopulationreview.com/continents"),
    ("2026 NSI National Health Care Retention & RN Staffing Report", "https://www.nsinursingsolutions.com/Documents/Library/NSI_National_Health_Care_Retention_Report.pdf"),
    ("BLS JOLTS job openings rate, health care and social assistance (via FRED)", "https://fred.stlouisfed.org/series/JTS6200JOR"),
    ("Volpp et al. 2009 (NEJM)", "https://doi.org/10.1056/NEJMsa0806819"),
    ("Halpern et al. 2015 (NEJM)", "https://doi.org/10.1056/NEJMoa1414293"),
    ("Charness & Gneezy 2009 (Econometrica)", "https://doi.org/10.3982/ECTA7416"),
    ("Jones & Marinescu 2022 (AEJ: Economic Policy)", "https://doi.org/10.1257/pol.20190299"),
    ("Haushofer & Shapiro 2016 (QJE)", "https://doi.org/10.1093/qje/qjw025"),
    ("Gneezy & Rustichini 2000 (Journal of Legal Studies)", "https://doi.org/10.1086/468061"),
    ("Deci, Koestner & Ryan 1999 (Psychological Bulletin)", "https://doi.org/10.1037/0033-2909.125.6.627"),
    ("Campbell 1979 (Evaluation and Program Planning)", "https://doi.org/10.1016/0149-7189(79)90048-X"),
    ("Kostka 2019 (New Media & Society)", "https://doi.org/10.1177/1461444819826402"),
]
for t, u in SPARK_UNITY_LINKS:
    sid = "su-" + re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:60]
    CATALOG[sid] = (t, u)

# Which sources each Page cites: page key -> [(source id, evidence string that must appear in the Page)]
CITES = {
    "open-gaps": [],
    "aprt-bi": [("aprt-v0-1", "spec_v0.1.json")],
    "amendment-impact": [
        ("amendment-impact-spec", "/workspace/impact-app/spec-v0.3.md"),
        ("lpt-research-paper", "Landscape_Pattern_Theory_Research_Paper.md"),
        ("aprt-v0-2-draft", "/workspace/precision/aprt-v0.2/"),
        ("aprt-v0-1", "/workspace/aprt-v0.1 (spec_v0.1.json, aprt_engine.py)"),
        ("versions-md", "/workspace/precision/VERSIONS.md (engine order"),
        ("plate-07", "https://juniper-brave-fern-river.grok.me/ (Plate 07"),
        ("amendment-links", "/workspace/amendment-links/LINKS.md"),
        ("concepts-report", "/workspace/concepts/REPORT.md"),
        ("lpt-card", "/workspace/library/_cards/lpt.md"),
        ("spark-card", "spark-pre-v0.1.md"),
    ],
    "lpt-aprt": [
        ("concepts-report", "/workspace/concepts/REPORT.md"),
        ("amendment-impact-spec", "/workspace/impact-app/spec-v0.1.md"),
        ("healthcheck-24h", "/workspace/healthcheck-24h.json"),
        ("aprt-v0-1", "/workspace/aprt-v0.1 (frozen, unmodified)"),
        ("uci-german-credit", "archive.ics.uci.edu/ml/machine-learning-databases/statlog/german/"),
    ],
    "spark-unity": [("spark-card", "Spark card (spark-pre-v0.1)"), ("aprt-v0-1", "/workspace/aprt-v0.1"), ("lpt-card", "LPT card")]
        + [("su-" + re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:60], u) for t, u in SPARK_UNITY_LINKS],
    "spark-two-branches": [("spark-card", "/workspace/library/_cards/spark-pre-v0.1.md")],
    "act-react": [
        ("google-trends", "Google Trends"),
        ("google-trends-help", "https://support.google.com/trends/answer/4365533"),
        ("nasa-power", "NASA POWER hourly point API"),
        ("open-meteo", "Open-Meteo forecast API"),
        ("nws-alerts", "NWS alerts API"),
        ("census-2020-metro", "US Census Bureau 2020 metropolitan statistical area populations"),
    ],
    "concept-impact": [
        ("concept-graph-concepts", "/workspace/concept-graph/concepts.json"),
        ("concept-graph-clean", "/workspace/concept-graph/graph_clean.json"),
        ("concept-graph-parse-report", "/workspace/concept-graph/parse_report.md"),
    ],
    "polymarket": [
        ("pm-final-findings", "Final Findings — Polymarket / Kalshi BTC"),
        ("pm-dispute-letter", "Oct 3 1H settlement dispute letter"),
        ("pm-tape-check", "BTC tape check"),
        ("pm-regulator-draft", "Regulator submission draft two"),
        ("pm-solution", "Proposed solution statement"),
        ("pm-distance-pdf", "Distance correlations page"),
        ("pm-memory", "MEMORY.md"),
        ("pm-soul", "SOUL.md"),
    ],
    "one-fraction": [],
    "distance": [],
    "bot-lines": [],
    "build-for-everyone": [],
    "hydrogen": [("brilliant-leagues", "brilliant.org/help/features/what-are-leagues-and-leaderboards/")],
    "universal": [
        ("codata-planck", "CODATA 2018/2022 Planck Constants (NIST)"),
        ("compendium", "Compendium"),
        ("nyu-margins", "pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/margin.html"),
        ("gics", "https://www.spglobal.com/spdji/en/landing/topic/gics/"),
        ("nasdaq-10k", "https://www.stocktitan.net/sec-filings/NDAQ/10-k.html"),
        ("ftse-russell", "ftse-russell-us-indexes-methodology-overview-cut-sheet.pdf"),
        ("sec-reg-g", "conditions-use-non-gaap-financial-measures"),
        ("csbs-compliance", "too-small-scale-what-10-years-data-say-about-community-bank-compliance-costs"),
        ("aba-cecl", "cecls-true-costs-come-into-focus"),
        ("hu-cecl-ssrn", "abstract_id=4934238"),
        ("fasb-asu-2025-05", "ASU%202025-05.pdf"),
        ("pwc-fasb-dates", "effective-dates-new-fasb-guidance.jhtml"),
        ("fasb-pir-842", "FASB%20PIR%20Nonpublic%20Entity%20Preparer%20Cost%20Survey%20Questions.pdf"),
    ],
}


# ---------------------------------------------------------------------------
# Hub sub-pages served on hub.blakeidle.com (added Jan 1, 2027).
# Each entry: (source id, evidence string that must appear in the page file).
# ---------------------------------------------------------------------------
HUB_PAGES = [
    ("hub-about", "About", "about/index.html"),
    ("hub-act-react", "Act–React (hub)", "act-react/index.html"),
    ("hub-beta", "Concept Impact beta", "beta/index.html"),
    ("hub-spark-share", "Spark share", "beta/spark-share/index.html"),
    ("hub-collabs", "Collabs", "collabs/index.html"),
    ("hub-converters", "Converters", "converters/index.html"),
    ("hub-discoveries", "Discoveries", "discoveries/index.html"),
    ("hub-files", "Files by subject", "files/index.html"),
    ("hub-flow", "Cross share (flow)", "flow/index.html"),
    ("hub-gdp", "Global GDP architecture", "gdp/index.html"),
    ("hub-gods-kingdom", "God's Kingdom", "gods-kingdom/index.html"),
    ("hub-lego", "Lego", "lego/index.html"),
    ("hub-levels", "Levels (One spark, every name)", "levels/index.html"),
    ("hub-music", "Music (Song correlation)", "music/index.html"),
    ("hub-open-gaps", "Open gaps (hub)", "open-gaps/index.html"),
    ("hub-pe", "Potential energy course", "pe/index.html"),
    ("hub-techjelly", "TechJelly — theory in practice", "techjelly/index.html"),
    ("hub-tree", "Subject tree", "tree/index.html"),
    ("hub-weakest-link", "Weakest link", "weakest-link/index.html"),
    ("hub-wiki", "Blake Idle wiki", "wiki/index.html"),
    ("hub-wire", "The Wire", "wire/index.html"),
]

HUB_CATALOG = {
    "discoveries-record": ("The discoveries record, shared by Blake Douglas Idle, 1 Jan 2027 (from his Muse.ai records)", None),
    "world-bank-national-accounts": ("World Bank national accounts", None),
    "musiclm-arxiv": ("MusicLM (Google researchers, 2023), arXiv", "https://arxiv.org/abs/2301.11325"),
    "illiac-suite": ("Illiac Suite, Illinois Distributed Museum", "https://distributedmuseum.illinois.edu/exhibit/illiac-suite/"),
    "jukebox-openai": ("Jukebox, OpenAI", "https://openai.com/index/jukebox/"),
    "cope-emi": ("David Cope's account, Experiments in Musical Intelligence (archived)", "https://web.archive.org/web/20140802071849/http://artsites.ucsc.edu/faculty/cope/experiments.htm"),
    "suno-axios": ("Suno comes out of stealth, Axios (Dec 20, 2023)", "https://www.axios.com/2023/12/20/suno-gen-ai-music-microsoft"),
    "daddys-car": ("Daddy's Car, François Pachet / Sony CSL Flow Machines", "https://www.francoispachet.fr/daddys-car/"),
    "udio-prnewswire": ("Udio launch, PR Newswire (2024)", "https://www.prnewswire.com/news-releases/former-google-deepmind-researchers-assemble-luminaries-across-music-and-tech-to-launch-udio-a-new-ai-powered-app-that-allows-anyone-to-create-extraordinary-music-in-an-instant-302113166.html"),
    "riaa-lawsuits-reuters": ("Music labels sue Suno and Udio, Reuters (June 24, 2024)", "https://www.reuters.com/technology/artificial-intelligence/music-labels-sue-ai-companies-suno-udio-us-copyright-infringement-2024-06-24/"),
    "gk-kjv": ("King James Version (KJV), eBible.org", None),
    "gk-web": ("World English Bible (WEB), eBible.org", None),
    "gk-jps": ("JPS Tanakh 1917, Sefaria", None),
    "gk-pickthall": ("Pickthall, The Meaning of the Glorious Koran (1930), Quran.com", None),
    "gk-arnold": ("Edwin Arnold, The Song Celestial (1885), Project Gutenberg #2388", None),
    "gk-muller": ("F. Max Müller, The Dhammapada (1881)", None),
    "gk-legge": ("James Legge, The Tao Teh King, Project Gutenberg #216", None),
    "tj-gift-economy": ("Gift economy, Wikipedia", "https://en.wikipedia.org/wiki/Gift_economy"),
    "tj-pattern-recognition": ("Pattern recognition, Wikipedia", "https://en.wikipedia.org/wiki/Pattern_recognition"),
    "tj-mdn-now": ("performance.now(), MDN Web Docs", "https://developer.mozilla.org/en-US/docs/Web/API/Performance/now"),
    "tj-mdn-raf": ("requestAnimationFrame(), MDN Web Docs", "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame"),
    "tj-w3c-hrtime": ("High Resolution Time, W3C", "https://www.w3.org/TR/hr-time-3/"),
    "tj-w3c-navtiming": ("Navigation Timing Level 2, W3C", "https://www.w3.org/TR/navigation-timing-2/"),
    "tj-fa-license": ("Font Awesome Free License", "https://fontawesome.com/license/free"),
    "concept-impact-page": ("Concept Impact page (Cursor canvas 'Impact', Purée's graph)", None),
    "distance-page": ("Distance (What still holds at any distance) Page", None),
    "actions-page": ("Actions (Act - React) Page", None),
    "cycle-link-card": ("Cycle-Link card", None),
    "google-trends-weather-export": ("Google Trends hourly 'weather' export (Nov 15, 2026)", None),
    "aligned-hourly": ("Aligned hourly Trends and satellite data (aligned_hourly_utc_20261115.csv)", None),
}
WIRE_SRCS = [["W02 · Bones to Books (reading to therapy dogs)","https://bbflpl.libcal.com/event/17587415"],["W03 · Oceanfront Bark","https://www.boynton-beach.org/Calendar.aspx?EID=2773&month=12&year=2026&day=19&calType=0"],["W04 · Good Day Market (downtown makers market)","https://www.boynton-beach.org/Calendar.aspx?EID=2797&month=12&year=2026&day=20&calType=0"],["W05 · Introduction to 3D Printing","https://bbflpl.libcal.com/event/17431167"],["W06 · Game Day for Teens","https://bbflpl.libcal.com/event/13963762"],["W07 · Christmas Eve candlelight services at BBCC","https://bbcc.church/event/christmas-eve-at-bbcc"],["W09 · Saturday Writers Studio","https://www.delraylibrary.org/classes-programs/saturday-writers-studio/"],["W10 · Open Fabric Studio","https://www.delraylibrary.org/classes-programs/open-fabric-studio/"],["W11 · Artist Market at the Creative Arts School","https://www.delraybeachfl.gov/Home/Components/Calendar/Event/3756/"],["W12 · Walk through the 100 Ft. Christmas Tree","https://www.delraybeachfl.gov/our-city/things-to-do/100-ft-christmas-tree/"],["W13 · FYAR Holiday Concert","https://www.zeffy.com/en-US/ticketing/fyar-holiday-concert--2026"],["W14 · Holiday STEM with the Gingerbread Man","https://pbclibrary.bibliocommons.com/v2/events/6a52772c88e9bf28003025b5"],["W15 · FREE Weekend Science monthly demos","https://www.myboca.us/2532/FREE-Weekend-Science"],["W16 · Technology & Innovation Center open hours","https://mandel-fl.whofi.com/calendar"],["W17 · Just for Me: Snowy Holiday (sensory-friendly)","https://www.frostscience.org/event/just-for-me-snowy-holiday/"],["W18 · PSLinLights and Noche Buena at The Port","https://www.cityofpsl.com/Government/Your-City-Government/Departments/Communications/Community-Engagement/PSLinLights/PSLinLights-at-The-Port-District"],["W19 · Free Holiday Community Family Festival","https://leescoop.com/holiday-community-family-festival-fort-myers-2026/"],["W20 · Orlando Public Library winter break improv show","https://centralfloridawave.com/news/orlando-public-library-winter-break-improv-flight-simulator-sewing-december-2026/"],["W22 · Freeside Atlanta makerspace Open House","https://www.meetup.com/freeside-atlanta/events/bqtrbvyjcqbdc/"],["W23 · AI Kickback: cowork and build with AI","https://www.hackathonmaxxing.com/event/new-york-dec19-ai-kickback"],["W24 · Audubon Christmas Bird Count","https://www.audubon.org/community-science/christmas-bird-count"],["W26 · Google Summer of Code 2027 (org applications open Jan 18)","https://opensource.googleblog.com/2026/12/collaborate-code-create-gsoc-2027-is-here.html"],["W27 · NASA Citizen Science projects (49 open projects)","https://science.nasa.gov/citizen-science/"],["W28 · Hour of AI activities","https://code.org/en-US/hour-of-ai"],["W29 · Winter Solstice Family Festival","https://www.rmg.co.uk/whats-on/national-maritime-museum/winter-solstice-festival"],["W30 · African Christmas at Union (community meal)","https://union.kk.dk/en/events/african-christmas"],["Trend source · DeepSeek V4.1 Flash: multimodal open-weights MoE, 552B backbone, up to 1M-token context","https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash"],["Trend source · Claude Code v2.1.353 and Claude updates","https://www.syntorak.com/ai-news/2026-12-19"],["Trend source · Coding agents: stablyai/orca runs a fleet of bots on your own subscription","https://github.com/stablyai/orca"],["Trend source · RAG / vector search: one year of pgvector in production, as a checklist","https://thecontext.dev/en/briefing/2026-12-19/"],["Trend source · Agent frameworks: Microsoft Agent Framework python-1.29.0 adds token, cost and time budgets","https://quidproquo.cc/posts/daily/2026-12-19-ai-agent-daily-en/"],["Trend source · AI chip and market rally: semiconductors up more than 15% over three sessions","https://theedgemalaysia.com/node/830395"],["Global news · Anthropic valuation","https://www.businesstoday.in/markets/story/anthropic-tops-2-trillion-valuation-ahead-of-nasdaq-100-debut-overtakes-meta-tsmc-574486-2026-12-19"],["Global news · Tariffs","https://international.astroawani.com/business-news/trumps-new-tariffs-aim-prise-global-trade-chinas-grip"]]
for i, (t, u) in enumerate(WIRE_SRCS):
    HUB_CATALOG["wire-%02d" % i] = (t, u)

HUB_CITES = {
    "hub-discoveries": [("discoveries-record", "Sources: Shared by Blake Douglas Idle, 1 Jan 2027 (from his Muse.ai records)")],
    "hub-gdp": [("su-imf-world-economic-outlook-october-2026", "IMF World Economic Outlook, October 2026"), ("world-bank-national-accounts", "World Bank national accounts")],
    "hub-music": [
        ("musiclm-arxiv", "https://arxiv.org/abs/2301.11325"),
        ("illiac-suite", "illiac-suite/"),
        ("jukebox-openai", "https://openai.com/index/jukebox/"),
        ("cope-emi", "artsites.ucsc.edu/faculty/cope/experiments.htm"),
        ("suno-axios", "https://www.axios.com/2023/12/20/suno-gen-ai-music-microsoft"),
        ("daddys-car", "https://www.francoispachet.fr/daddys-car/"),
        ("udio-prnewswire", "launch-udio-a-new-ai-powered-app"),
        ("riaa-lawsuits-reuters", "music-labels-sue-ai-companies-suno-udio"),
    ],
    "hub-gods-kingdom": [
        ("gk-kjv", "King James Version (KJV)"),
        ("gk-web", "World English Bible (WEB)"),
        ("gk-jps", "JPS Tanakh 1917"),
        ("gk-pickthall", "Pickthall, The Meaning of the Glorious Koran"),
        ("gk-arnold", "Edwin Arnold, The Song Celestial"),
        ("gk-muller", "Max Müller, The Dhammapada"),
        ("gk-legge", "James Legge, The Tao Teh King"),
    ],
    "hub-techjelly": [
        ("tj-gift-economy", "https://en.wikipedia.org/wiki/Gift_economy"),
        ("tj-pattern-recognition", "https://en.wikipedia.org/wiki/Pattern_recognition"),
        ("tj-mdn-now", "https://developer.mozilla.org/en-US/docs/Web/API/Performance/now"),
        ("tj-mdn-raf", "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame"),
        ("tj-w3c-hrtime", "https://www.w3.org/TR/hr-time-3/"),
        ("tj-w3c-navtiming", "https://www.w3.org/TR/navigation-timing-2/"),
        ("tj-fa-license", "https://fontawesome.com/license/free"),
    ],
    "hub-wire": [("wire-%02d" % i, u) for i, (t, u) in enumerate(WIRE_SRCS)],
    "hub-beta": [
        ("concept-impact-page", "Parsed from Purée's graph"),
        ("spark-card", "Spark card"),
        ("aprt-v0-1", "APRT v0.1 engine, spec, benchmark, and results"),
        ("lpt-card", "LPT card"),
        ("cycle-link-card", "Cycle-Link card"),
        ("distance-page", "What still holds at any distance"),
        ("actions-page", "Cursor canvas 'Actions'"),
        ("lpt-research-paper", "Landscape-Pattern Theory: Open-Spiral Residual Extraction and Scale-Invariant Pattern Recognition"),
        ("compendium", "God's Compendium"),
        ("google-trends", "Google Trends hourly"),
        ("aligned-hourly", "aligned_hourly_utc_20261115.csv"),
    ],
}

SUP = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")

def superscript(n):
    return str(n).translate(SUP)

def build(sources_dir, hub_dir=None):
    all_catalog = dict(CATALOG)
    all_catalog.update(HUB_CATALOG)
    pages = [(k, t, c, u, None) for k, t, c, u in PAGES]
    if hub_dir:
        pages += [(k, t, None, "https://hub.blakeidle.com/" + f.replace("index.html", ""), f) for k, t, f in HUB_PAGES]
    titles = {p[0]: p[1] for p in pages}
    texts = {}
    for k, t, c, u, f in pages:
        if f is None:
            p = os.path.join(sources_dir, k + ".canvas.tsx")
        else:
            p = os.path.join(hub_dir, f)
        txt = open(p, encoding="utf-8").read() if os.path.exists(p) else None
        if txt is not None and k == "hub-gods-kingdom":
            # The translations are loaded from the page's data files.
            for extra in ("gods-kingdom/data/traditions.json", "gods-kingdom/js/data.js"):
                ep = os.path.join(hub_dir, extra)
                if os.path.exists(ep):
                    txt += "\n" + open(ep, encoding="utf-8").read()
        if txt is not None and k == "hub-beta":
            bp = os.path.join(hub_dir, "beta/concepts.json")
            if os.path.exists(bp):
                txt += "\n" + open(bp, encoding="utf-8").read()
        texts[k] = txt
    cites = dict(CITES)
    cites.update(HUB_CITES)
    used = {sid: [] for sid in all_catalog}
    page_sources = {}
    missing = []
    for k, *_ in pages:
        ids = []
        for sid, ev in cites.get(k, []):
            if texts[k] is None:
                missing.append((k, sid, "page source not saved"))
                continue
            if ev not in texts[k]:
                missing.append((k, sid, "evidence not found"))
                continue
            if sid not in ids:
                ids.append(sid)
                used[sid].append(k)
        page_sources[k] = ids
    order = [p[0] for p in pages]
    sources = []
    for sid, ps in used.items():
        if not ps:
            continue
        title, url = all_catalog[sid]
        sources.append({
            "id": sid,
            "title": title,
            "url": url,
            "count": len(ps),
            "pages": [titles[p] for p in sorted(ps, key=order.index)],
            "page_keys": sorted(ps, key=order.index),
        })
    sources.sort(key=lambda s: (-s["count"], s["title"].lower()))
    reg = {
        "generated_by": "build_sources.py",
        "count_means": "Number of counted pages that cite the source: the 14 public Pages listed on hub.blakeidle.com, the Universal ONE Metric Page, and the hub sub-pages.",
        "counted_pages": [
            {"key": k, "title": t, "canvas_id": c, "url": u, "sources": page_sources[k]}
            for k, t, c, u, f in pages
        ],
        "sources": sources,
    }
    return reg, missing

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sources-dir", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "sources-pages"))
    ap.add_argument("--out", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "sources.json"))
    ap.add_argument("--hub-dir", default=None, help="Hub repo root; adds the hub sub-pages to the count.")
    a = ap.parse_args()
    reg, missing = build(a.sources_dir, a.hub_dir)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(reg, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"{len(reg['sources'])} sources across {len(reg['counted_pages'])} pages -> {a.out}")
    for s in reg["sources"][:12]:
        print(f"  {s['count']}  {s['title']}")
    for m in missing:
        print("  MISSING:", *m, file=sys.stderr)

if __name__ == "__main__":
    main()
