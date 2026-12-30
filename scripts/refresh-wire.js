"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const WIRE_HTML = path.join(root, "wire", "index.html");
const SEED_PATH = path.join(root, "wire", "seed.json");
const UA =
  "Mozilla/5.0 (compatible; BlakeIdleHubWire/1.0; +https://hub.blakeidle.com/wire/)";

const RINGS = [
  { code: "004", radius: 4, ri: 0, scope: "local", place: "Boynton Beach / Ocean Ridge / Briny Breezes", prox: 1 },
  { code: "012", radius: 12, ri: 1, scope: "local", place: "Delray Beach / Lake Worth Beach / Lantana / Boca Raton", prox: 0.876 },
  { code: "036", radius: 36, ri: 2, scope: "regional", place: "West Palm Beach / Boca Raton / Fort Lauderdale", prox: 0.75 },
  { code: "108", radius: 108, ri: 3, scope: "regional", place: "Miami / Port St. Lucie", prox: 0.624 },
  { code: "324", radius: 324, ri: 4, scope: "statewide", place: "Fort Myers / Orlando / Gainesville", prox: 0.5 },
  { code: "972", radius: 972, ri: 5, scope: "national", place: "Southeast US (Atlanta)", prox: 0.376 },
  { code: "2916", radius: 2916, ri: 6, scope: "national", place: "North America (New York, Americas)", prox: 0.25 },
  { code: "8748", radius: 8748, ri: 7, scope: "global", place: "Transatlantic (London)", prox: 0.124 },
  { code: "26244", radius: 26244, ri: 8, scope: "global", place: "Global / online / orbital", prox: 0 },
];

const SKIP_TITLE = /library clos|happy new year|holiday break camp/i;
const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function isoDate(d) {
  return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
}

function etParts(date) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  });
  const parts = {};
  fmt.formatToParts(date).forEach(function (p) {
    parts[p.type] = p.value;
  });
  return parts;
}

function editionStamp(now) {
  const p = etParts(now);
  const utcH = pad(now.getUTCHours());
  const utcM = pad(now.getUTCMinutes());
  const weekday = p.weekday;
  const shortDay = weekday.slice(0, 3);
  return {
    iso: isoDate(new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }) + " UTC")),
    titleDate: weekday + ", " + p.month + " " + p.day + ", " + p.year,
    shortDate: shortDay + " " + p.month + " " + p.day + ", " + p.year,
    stamp:
      "Edition: " +
      shortDay +
      " " +
      p.month +
      " " +
      p.day +
      ", " +
      p.year +
      " · " +
      p.hour +
      ":" +
      p.minute +
      " " +
      p.dayPeriod +
      " " +
      p.timeZoneName +
      " / " +
      utcH +
      ":" +
      utcM +
      " UTC · present tense",
    footerDate: p.day + " " + p.month + " " + p.year,
    utc: utcH + ":" + utcM + " UTC",
  };
}

function todayEtIso(now) {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return p;
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,application/json,application/rss+xml,text/xml,*/*" },
    redirect: "follow",
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, url: res.url, text: text };
}

async function urlStatus(url) {
  if (!url) return { status: 0, finalUrl: url };
  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { "User-Agent": UA, Accept: "*/*" },
      redirect: "follow",
    });
    return { status: res.status, finalUrl: res.url };
  } catch (err) {
    return { status: 0, finalUrl: url, error: String(err && err.message ? err.message : err) };
  }
}

function parseBoyntonRss(xml) {
  const items = [];
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
  blocks.forEach(function (block) {
    function tag(name) {
      const m = block.match(new RegExp("<" + name + ">([\\s\\S]*?)</" + name + ">"));
      return m ? decodeXml(m[1].trim()) : "";
    }
    items.push({
      title: tag("title"),
      url: tag("link"),
      dates: tag("calendarEvent:EventDates"),
      times: tag("calendarEvent:EventTimes"),
      location: tag("calendarEvent:Location"),
    });
  });
  return items;
}

function decodeXml(value) {
  return String(value).replace(/&(#39|#x27|quot|apos|lt|gt|amp);/gi, function (entity, name) {
    switch (String(name).toLowerCase()) {
      case "#39":
      case "#x27":
      case "apos":
        return "'";
      case "quot":
        return '"';
      case "lt":
        return "<";
      case "gt":
        return ">";
      case "amp":
        return "&";
      default:
        return entity;
    }
  });
}

function parseUsDate(text) {
  const m = String(text || "").match(
    /(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})/i
  );
  if (!m) return null;
  const month = MONTHS[m[1].toLowerCase()];
  return m[3] + "-" + pad(month) + "-" + pad(Number(m[2]));
}

function parseDateRangeEnd(text) {
  const parts = String(text || "").split("-");
  if (parts.length < 2) return parseUsDate(text);
  return parseUsDate(parts[parts.length - 1]) || parseUsDate(text);
}

function formatWhen(iso, times) {
  const d = new Date(iso + "T12:00:00Z");
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(d);
  const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(d);
  const day = d.getUTCDate();
  const time = times ? ", " + times.replace(/\s+/g, " ") + " ET" : "";
  return weekday + " " + month + " " + day + time;
}

function dayLabel(iso, today) {
  if (iso === today) return "Today";
  const t = new Date(today + "T12:00:00Z");
  const n = new Date(iso + "T12:00:00Z");
  const diff = Math.round((n - t) / 86400000);
  if (diff === 1) return "Tomorrow";
  if (diff > 1 && diff < 7) {
    return new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(n);
  }
  return "Upcoming";
}

function catsFor(title, categories) {
  const blob = (title + " " + (categories || "")).toLowerCase();
  const cats = [];
  function add(c) {
    if (cats.indexOf(c) < 0) cats.push(c);
  }
  if (/teen|kid|youth|baby|story time|children|family/.test(blob)) add("kids opportunities");
  if (/game|movie|concert|dungeon/.test(blob)) add("entertainment");
  if (/stem|science|lecture|book|career|decision/.test(blob)) add("educators");
  if (/stem|science|sublimation|studio|print/.test(blob)) add("STEM");
  if (/quilt|craft|card|art|make and mingle|vision box|kinusaiga/.test(blob)) add("artists");
  if (/quilt|craft|studio|orientation|sublimation/.test(blob)) add("builds");
  if (/market|lecture|book|culture/.test(blob)) add("culture");
  if (/career|employment/.test(blob)) add("scholars");
  if (/writer|book club|book buzz/.test(blob)) add("writers");
  if (!cats.length) add("culture");
  return cats.slice(0, 3);
}

function ipFor(cats) {
  const ip = { locates: 0.3, repairs: 0.2, maintains: 0.55, strengthens: 0.7 };
  if (cats.indexOf("STEM") >= 0 || cats.indexOf("builds") >= 0) ip.strengthens = 0.8;
  if (cats.indexOf("kids opportunities") >= 0) ip.maintains = 0.7;
  return ip;
}

function whenKey(iso, times) {
  let minutes = 12 * 60;
  const m = String(times || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (m) {
    let h = Number(m[1]) % 12;
    if (/pm/i.test(m[3])) h += 12;
    minutes = h * 60 + Number(m[2]);
  }
  return iso + "T" + String(minutes).padStart(4, "0");
}

function baseItem(partial) {
  const ring = RINGS[partial.ri];
  const cats = partial.cats;
  const ip = partial.ip || ipFor(cats);
  const ipScore = (ip.locates + ip.repairs + ip.maintains + ip.strengthens) / 4;
  const ipTop = Object.keys(ip).sort(function (a, b) {
    return ip[b] - ip[a];
  })[0];
  return {
    id: partial.id,
    t: partial.t,
    cats: cats,
    when: partial.when,
    d: partial.d,
    place: partial.place,
    dist: partial.dist,
    url: partial.url,
    free: partial.free,
    state: partial.state,
    src: partial.src,
    age: partial.age || "See source",
    ethics: "Open / inclusive",
    religion: partial.religion || "Open / secular",
    culture: partial.culture || "Community",
    hobbies: partial.hobbies || cats.join("; "),
    gender: "Open to all genders",
    family: partial.family || "Open to the public",
    land: partial.land || "Public venue",
    assets: partial.assets || "See source",
    income: partial.free ? "Zero-cost / all income" : "Price not stated",
    residence: partial.ri <= 1 ? "Local residents and visitors" : "See source",
    ring: ring.radius,
    code: ring.code,
    ri: ring.ri,
    scope: ring.scope,
    trends: partial.trends || [],
    ip: ip,
    ipScore: ipScore,
    ipTop: ipTop,
    calname: "Open day",
    sunday: false,
    whenKey: partial.whenKey,
    day: partial.day,
  };
}

function computeDerived(items) {
  const n = items.length || 1;
  const weights = RINGS.map(function (r) {
    return 1 / Math.log(r.radius);
  });
  const wSum = weights.reduce(function (a, b) {
    return a + b;
  }, 0);
  const rings = RINGS.map(function (r, i) {
    const group = items.filter(function (x) {
      return x.code === r.code;
    });
    return {
      code: r.code,
      radius: r.radius,
      place: r.place,
      n: group.length,
      share: weights[i] / wSum,
      obsDensity: group.length / n,
      corrShare: 0,
      lptDensity: 0,
      lptCoherence: 0,
      h: 0,
      meanCorr: 0,
    };
  });

  items.forEach(function (it) {
    const ring = RINGS[it.ri];
    const free = it.free ? 1 : 0.5;
    it.avail = 0.5 * ring.prox + 0.5 * free;
    const trendMatch = it.trends && it.trends.length ? Math.min(1, 0.45 + 0.15 * it.trends.length) : 0.2;
    it.pot = 0.6 * trendMatch + 0.4 * it.ipScore;
    const stateScore = it.state === "kinetic" ? 1 : it.state === "planned" ? 0.85 : 0.6;
    it.act = 0.5 * 0.85 + 0.5 * stateScore;
    it.corr = 0.3 * it.avail + 0.4 * it.pot + 0.3 * it.act;
  });

  const corrTotal = items.reduce(function (a, x) {
    return a + x.corr;
  }, 0) || 1;
  rings.forEach(function (rg) {
    const group = items.filter(function (x) {
      return x.code === rg.code;
    });
    rg.corrShare = group.reduce(function (a, x) {
      return a + x.corr;
    }, 0) / corrTotal;
    rg.lptDensity = rg.obsDensity - rg.share;
    rg.lptCoherence = rg.corrShare - rg.share;
    rg.meanCorr = group.length
      ? group.reduce(function (a, x) {
          return a + x.corr;
        }, 0) / group.length
      : 0;
    rg.h = group.length
      ? group.length /
        group.reduce(function (a, x) {
          return a + 1 / x.corr;
        }, 0)
      : 0;
  });

  let prev = "0".repeat(64);
  items.forEach(function (it) {
    const ring = rings[it.ri];
    it.payload = ring.n ? ring.share / ring.n : 0;
    it.energy = it.corr * it.payload * 100;
    it.ringLpt = ring.lptCoherence;
    it.lptItem = ring.n ? ring.obsDensity / ring.n - ring.share / n : 0;
    it.spark = Boolean(it.free && it.corr >= 0.75);
    it.residual = it.spark;
    const catGroup = Math.min(7, Math.max(0, it.cats.length));
    const trendBits = it.trends && it.trends.length ? it.trends[0] & 15 : 0;
    const bits =
      ((it.ri + 1) << 12) |
      (catGroup << 9) |
      (trendBits << 5) |
      ((it.free ? 1 : 0) << 4) |
      (1 << 2) |
      2;
    it.bits = bits.toString(2).padStart(16, "0");
    it.hex = bits.toString(16).toUpperCase().padStart(4, "0");
    const entry = [it.id, it.t, it.when, it.url, it.code, it.corr.toFixed(6)].join("|");
    it.prev = prev;
    it.hash = sha256(prev + entry);
    it.hashResidual = parseInt(it.hash.slice(0, 8), 16) / 2 ** 32;
    prev = it.hash;
    it.fracRaw = it.payload * it.corr;
    it.signed = (it.corr - (ring.meanCorr || it.corr)) * it.payload * 100;
    it.backflow = it.corr * ring.share;
  });

  const fracSum = items.reduce(function (a, x) {
    return a + x.fracRaw;
  }, 0) || 1;
  items.forEach(function (it) {
    it.frac = it.fracRaw / fracSum;
  });

  const overallH = items.length
    ? items.length /
      items.reduce(function (a, x) {
        return a + 1 / x.corr;
      }, 0)
    : 0;
  const ringHs = rings.filter(function (r) {
    return r.n;
  });
  const ringWeightedH = ringHs.length
    ? ringHs.reduce(function (a, r) {
        return a + r.share;
      }, 0) /
      ringHs.reduce(function (a, r) {
        return a + r.share / r.h;
      }, 0)
    : 0;

  return {
    rings: rings,
    finalHash: prev,
    overallH: overallH,
    ringWeightedH: ringWeightedH,
  };
}

function stillCurrent(item, today) {
  if (item.state === "potential" || /ongoing/i.test(item.when) || /through/i.test(item.when)) {
    if (item.id === "W18") return today <= "2026-12-31";
    if (item.id === "W24") return today <= "2027-01-05";
    return true;
  }
  return item.d >= today;
}

async function collectLibraryEvents(today) {
  const out = [];
  const start = new Date(today + "T12:00:00Z");
  for (let i = 0; i < 16; i += 1) {
    const d = new Date(start.getTime() + i * 86400000);
    const iso = isoDate(d);
    const url =
      "https://bbflpl.libcal.com/ajax/calendar/list?c=-1&date=" +
      iso +
      "&perpage=100&page=1&audience=&cats=&camps=&inc=0";
    try {
      const res = await fetchText(url);
      if (!res.ok) continue;
      const data = JSON.parse(res.text);
      (data.results || []).forEach(function (ev) {
        if (!ev || !ev.title || SKIP_TITLE.test(ev.title)) return;
        if (ev.all_day && /closed|closes/i.test(ev.title)) return;
        const day = (ev.ymd || "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3") || iso;
        if (day < today) return;
        const times = ev.all_day ? "" : [ev.start, ev.end].filter(Boolean).join("-");
        out.push({
          source: "library",
          title: ev.title,
          url: ev.url,
          d: day,
          times: times,
          place: (ev.location || "Boynton Beach City Library") + ", Boynton Beach",
          cats: catsFor(ev.title, ev.categories),
          src: "Boynton Beach City Library calendar",
          age: (ev.audiences || []).map(function (a) { return a.name; }).join("; ") || "See source",
        });
      });
    } catch (err) {
      console.error("LibCal fetch failed for " + iso + ": " + err.message);
    }
  }
  return out;
}

async function collectCityEvents(today) {
  const url = "https://www.boynton-beach.org/RSSFeed.aspx?ModID=58&CID=All-0";
  const res = await fetchText(url);
  if (!res.ok) {
    console.error("Boynton RSS HTTP " + res.status);
    return [];
  }
  return parseBoyntonRss(res.text)
    .map(function (ev) {
      const start = parseUsDate(ev.dates);
      const end = parseDateRangeEnd(ev.dates) || start;
      return {
        source: "city",
        title: ev.title,
        url: ev.url,
        d: start,
        end: end,
        times: ev.times,
        place: ev.location || "Boynton Beach, FL",
        cats: catsFor(ev.title, ""),
        src: "City of Boynton Beach calendar RSS",
        range: ev.dates,
      };
    })
    .filter(function (ev) {
      if (!ev.d || !ev.title || SKIP_TITLE.test(ev.title)) return false;
      if (/advisory board|commission meeting|council/i.test(ev.title)) return false;
      return (ev.end || ev.d) >= today;
    });
}

function titleKey(title) {
  return String(title || "")
    .toLowerCase()
    .replace(/game day for teens!?/g, "game day")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function dedupe(events) {
  const seen = new Set();
  const out = [];
  events.forEach(function (ev) {
    const key = titleKey(ev.title) + "|" + ev.d;
    if (seen.has(key) || seen.has(ev.url)) return;
    seen.add(key);
    seen.add(ev.url);
    out.push(ev);
  });
  return out;
}

function pickLocalEvents(events) {
  const sorted = events.slice().sort(function (a, b) {
    return a.d.localeCompare(b.d) || a.title.localeCompare(b.title);
  });
  const picked = [];
  const perDay = {};
  sorted.forEach(function (ev) {
    perDay[ev.d] = (perDay[ev.d] || 0) + 1;
    if (perDay[ev.d] > 3) return;
    if (picked.length >= 18) return;
    picked.push(ev);
  });
  return picked;
}

function fingerprint(payload) {
  const copy = JSON.parse(JSON.stringify(payload));
  delete copy.edition;
  if (copy.amendments) {
    copy.amendments = copy.amendments.filter(function (a) {
      return !/refresh/i.test(a.text);
    });
  }
  return sha256(JSON.stringify(copy));
}

function replaceOnce(html, re, next) {
  if (!re.test(html)) {
    throw new Error("Pattern not found: " + re);
  }
  return html.replace(re, next);
}

function updateHtml(html, data) {
  const ed = data.edition;
  html = replaceOnce(html, /<title>The Wire · [^<]*<\/title>/, "<title>The Wire · " + ed.titleDate + "</title>");
  html = replaceOnce(
    html,
    /<meta name="description" content="[^"]*">/,
    '<meta name="description" content="' +
      ed.titleDate +
      " edition of The Wire: free activities and collaboration opportunities across nine proximity rings, with ledger traces and educational views.\">"
  );
  html = replaceOnce(
    html,
    /<h1 class="display-6 mb-2">The Wire · [^<]*<\/h1>/,
    '<h1 class="display-6 mb-2">The Wire · ' + ed.titleDate + "</h1>"
  );
  html = replaceOnce(html, /<div class="stamp">[\s\S]*?<\/div>/, '<div class="stamp">' + ed.stamp + "</div>");
  html = replaceOnce(
    html,
    /<p class="mb-2">Self-contained HTML edition[\s\S]*?<\/p>/,
    '<p class="mb-2">Self-contained HTML edition of the daily feed of free activities and collaboration opportunities, centered on the approximate Boynton Beach, FL city center (26.5253° N, 80.0664° W; not personal GPS). Nine GPS proximity rings from 4 to 26,244 miles, Top 13 trends, calendar action→reaction examples, 11-dimension drill-down, Spark Public Ledger hash-chain bit traces, fractional sparks, signed energy, back-flow strength, and Landscape-Pattern Theory residuals. This edition lists ' +
      data.items.length +
      " verified items.</p>"
  );
  html = replaceOnce(
    html,
    /The same \d+ items sit behind every view\./,
    "The same " + data.items.length + " items sit behind every view."
  );
  html = html.replace(
    /<p class="sub">(?:Dec 19 trend list,|Top 13 trend list last verified)[\s\S]*?<\/p>/,
    '<p class="sub">Top 13 trend list last verified Sat Dec 19, 2026. Source links are rechecked on each Wire refresh. Each trend stays tagged verified-public with its source, or user-prompt-sample when no public source is on file. Foreshadowing lines are inline forecasts, not measurements. Sector % is the share of the Top 13 trends in each sector (count ÷ 13). It describes this trend list only, not market-wide revenue or search volume.</p>'
  );
  html = html.replace(
    /Updated \d+ [A-Z][a-z]{2} \d{4}\./,
    "Updated " + ed.footerDate + "."
  );
  html = replaceOnce(
    html,
    /<script id="data" type="application\/json">[\s\S]*?<\/script>/,
    '<script id="data" type="application/json">' + JSON.stringify(data) + "</script>"
  );
  html = html.replace(
    /\$\("glanceText"\)\.textContent=(?:"[^"]*"|D\.edition\.glance);/,
    '$("glanceText").textContent=D.edition.glance;'
  );
  html = html.replace(
    /"Fractional sparks, signed energy, and back-flow strength are deterministic model metrics added at 7:05 AM EST\."/,
    '"Fractional sparks, signed energy, and back-flow strength are deterministic model metrics recomputed on each refresh."'
  );
  return html;
}

function updateHubCopy(edition) {
  const files = [
    {
      file: path.join(root, "index.html"),
      re: /(?:Saturday, Dec 19, 2026|[A-Z][a-z]+day, [A-Z][a-z]{2} \d{1,2}, \d{4}) edition\. Free activities and collaboration opportunities across nine proximity rings, with sortable tables, educational views, and ledger traces\. Sample and model labels stay visible\./,
      next:
        edition.titleDate +
        " edition. Free activities and collaboration opportunities across nine proximity rings, with sortable tables, educational views, and ledger traces. Sample and model labels stay visible.",
    },
    {
      file: path.join(root, "open-gaps", "index.html"),
      re: /(?:Saturday, Dec 19, 2026|[A-Z][a-z]+day, [A-Z][a-z]{2} \d{1,2}, \d{4}) edition of free activities and collaboration opportunities across nine proximity rings\./,
      next: edition.titleDate + " edition of free activities and collaboration opportunities across nine proximity rings.",
    },
    {
      file: path.join(root, "tree", "data.js"),
      re: /(?:Saturday, Dec 19, 2026|[A-Z][a-z]+day, [A-Z][a-z]{2} \d{1,2}, \d{4}) edition of free activities across nine proximity rings\./g,
      next: edition.titleDate + " edition of free activities across nine proximity rings.",
    },
    {
      file: path.join(root, "tree", "data.js"),
      re: /(?:Saturday, Dec 19, 2026|[A-Z][a-z]+day, [A-Z][a-z]{2} \d{1,2}, \d{4}) proximity feed\./g,
      next: edition.titleDate + " proximity feed.",
    },
    {
      file: path.join(root, "README.md"),
      re: /`wire\/` is The Wire, the Saturday, Dec 19, 2026 edition of free activities and collaboration opportunities across nine proximity rings\./,
      next:
        "`wire/` is The Wire, a proximity feed of free activities and collaboration opportunities across nine rings. A scheduled job refreshes the page from public sources and commits only when the feed content changed.",
    },
  ];
  files.forEach(function (item) {
    if (!fs.existsSync(item.file)) return;
    const before = fs.readFileSync(item.file, "utf8");
    const after = before.replace(item.re, item.next);
    if (after !== before) fs.writeFileSync(item.file, after);
  });
}

async function verifyTrends(trends) {
  const kept = [];
  for (const trend of trends) {
    if (!trend.url) {
      kept.push(trend);
      continue;
    }
    const st = await urlStatus(trend.url);
    if (st.status === 404 || st.status === 410) {
      console.error("Dropping trend with missing source: " + trend.url);
      continue;
    }
    kept.push(trend);
  }
  return kept;
}

async function main() {
  const now = new Date();
  const today = todayEtIso(now);
  const seed = readJson(SEED_PATH);
  const htmlBefore = fs.readFileSync(WIRE_HTML, "utf8");

  const library = await collectLibraryEvents(today);
  const city = await collectCityEvents(today);
  const local = pickLocalEvents(dedupe(library.concat(city)));

  const items = [];
  let nextId = 1;
  local.forEach(function (ev) {
    const id = "W" + String(nextId).padStart(2, "0");
    nextId += 1;
    items.push(
      baseItem({
        id: id,
        t: ev.title,
        cats: ev.cats,
        when: ev.range && ev.range.indexOf("-") >= 0 ? ev.range + (ev.times ? ", " + ev.times + " ET" : "") : formatWhen(ev.d, ev.times),
        d: ev.d,
        place: ev.place,
        dist: 0.8,
        url: ev.url,
        free: 1,
        state: ev.d === today ? "kinetic" : "planned",
        src: ev.src,
        age: ev.age,
        ri: 0,
        whenKey: whenKey(ev.d, ev.times),
        day: dayLabel(ev.d, today),
      })
    );
  });

  for (const old of seed.ongoing) {
    if (!stillCurrent(old, today)) continue;
    const st = await urlStatus(old.url);
    if (st.status === 404 || st.status === 410) {
      console.error("Dropping ongoing item with missing URL: " + old.url);
      continue;
    }
    items.push(
      baseItem({
        id: old.id,
        t: old.t,
        cats: old.cats,
        when: old.when,
        d: old.d < today && (old.state === "potential" || /ongoing|through/i.test(old.when)) ? today : old.d,
        place: old.place,
        dist: old.dist,
        url: old.url,
        free: old.free,
        state: old.state,
        src: old.src,
        age: old.age,
        religion: old.religion,
        culture: old.culture,
        hobbies: old.hobbies,
        family: old.family,
        land: old.land,
        assets: old.assets,
        ri: old.ri,
        trends: old.trends,
        ip: old.ip,
        whenKey: old.whenKey,
        day: old.state === "potential" ? "Open / potential" : old.day,
      })
    );
  }

  if (!items.length) {
    throw new Error("Refresh produced no verified items; refusing to publish an empty Wire.");
  }

  items.forEach(function (item, i) {
    item.id = "W" + String(i + 1).padStart(2, "0");
  });

  const derived = computeDerived(items);
  const trends = await verifyTrends(seed.trends);
  const stamp = editionStamp(now);
  const glanceBits = items.slice(0, 4).map(function (x) {
    return x.t + " (" + x.id + ", " + x.when + ")";
  });
  const edition = {
    iso: today,
    titleDate: stamp.titleDate,
    stamp: stamp.stamp,
    utc: stamp.utc,
    footerDate: stamp.footerDate,
    glance:
      "Checked " +
      stamp.titleDate +
      " from public library and city calendars plus ongoing public programs. Next items: " +
      glanceBits.join("; ") +
      ".",
  };

  const amendments = [
    {
      ts: stamp.stamp.replace("Edition: ", "").replace(" · present tense", ""),
      text:
        "Refresh keeps " +
        items.length +
        " verified items from public sources. Past dated events from the Dec 19 edition leave the active feed.",
    },
    {
      ts: stamp.stamp.replace("Edition: ", "").replace(" · present tense", ""),
      text: "Local items come from the Boynton Beach City Library calendar and the City of Boynton Beach calendar RSS.",
    },
    {
      ts: stamp.stamp.replace("Edition: ", "").replace(" · present tense", ""),
      text: "Ongoing public programs stay listed while their source pages still resolve and their season or window is open.",
    },
  ];

  const data = {
    edition: edition,
    items: items,
    trends: trends,
    rings: derived.rings,
    consensus: seed.consensus,
    calendar: seed.calendar,
    amendments: amendments,
    globalNews: seed.globalNews,
    assumptions: [
      "Sample beta data is used where labeled.",
      "Feed items are public listings checked at refresh time.",
      "Proximity uses the approximate Boynton Beach city center.",
      "Payload actuals are not measured; payload_estimate = ring residual share / items in ring.",
      "LPT residuals are an inline beta definition: observed ring share (items or correlation) minus inverse-log residual share.",
      "Calendar rows from the Dec 19 edition stay labeled as recorded notes or sample beta data.",
      "Top paid searches are unmeasured.",
      "spark-public-ledger, daily-trend-forecaster and analysis-delegator are not installed; traces, forecasts and insights are computed inline.",
    ],
    finalHash: derived.finalHash,
    overallH: derived.overallH,
    ringWeightedH: derived.ringWeightedH,
    sunday: items.filter(function (x) { return /Sun /.test(x.when); }).map(function (x) { return x.id; }),
    sectors: seed.sectors,
  };

  const currentMatch = htmlBefore.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
  let previous = null;
  if (currentMatch) {
    try {
      previous = JSON.parse(currentMatch[1]);
    } catch (err) {
      previous = null;
    }
  }

  const changed = !previous || fingerprint(previous) !== fingerprint(data);
  if (!changed) {
    console.log("Wire content unchanged; leaving the edition date as last real update.");
    return;
  }

  const htmlAfter = updateHtml(htmlBefore, data);
  fs.writeFileSync(WIRE_HTML, htmlAfter);
  updateHubCopy(edition);
  console.log("Wire refreshed for " + edition.titleDate + " with " + items.length + " items.");
}

main().catch(function (err) {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
