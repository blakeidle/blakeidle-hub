"use strict";

const fs = require("fs");
const path = require("path");

const root = fs.realpathSync(path.resolve(__dirname, "..", ".."));
const skipDirs = new Set([".git", "node_modules", "_site"]);
const UA =
  "Mozilla/5.0 (compatible; BlakeIdleHubLinkCheck/1.0; +https://hub.blakeidle.com/)";

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(child, files);
      continue;
    }
    if (entry.isFile() && /\.(html|js|md)$/.test(entry.name)) files.push(child);
  }
}

function collect(text) {
  const urls = new Set();
  const re = /https:\/\/[^\s"'<>\\)]+/g;
  let match;
  while ((match = re.exec(text))) {
    let url = match[0].replace(/[.,;]+$/, "");
    if (url.includes("{{") || url.includes("${")) continue;
    if (/\/$/.test(url) && /suno\.com\/(song|embed)\/$/.test(url)) continue;
    if (/[?=&]$/.test(url)) continue;
    urls.add(url);
  }
  return urls;
}

async function check(url) {
  const controller = new AbortController();
  const timer = setTimeout(function () {
    controller.abort();
  }, 20000);
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "*/*" },
      signal: controller.signal,
    });
    return { status: res.status, finalUrl: res.url };
  } catch (err) {
    return { status: 0, error: String(err && err.message ? err.message : err) };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const files = [];
  walk(root, files);
  const urls = new Map();
  files.forEach(function (file) {
    const rel = path.relative(root, file);
    collect(fs.readFileSync(file, "utf8")).forEach(function (url) {
      if (!urls.has(url)) urls.set(url, []);
      urls.get(url).push(rel);
    });
  });

  const list = Array.from(urls.keys()).sort();
  const missing = [];
  const blocked = [];
  for (const url of list) {
    const result = await check(url);
    if (result.status === 404 || result.status === 410) {
      missing.push(url + " (" + urls.get(url).join(", ") + ")");
      console.error("FAIL 404 " + url);
    } else if (result.status === 0) {
      blocked.push(url + " :: " + result.error);
      console.error("WARN fetch " + url + " :: " + result.error);
    } else if (result.status === 401 || result.status === 403 || result.status === 429) {
      blocked.push(url + " HTTP " + result.status);
      console.log("WARN " + result.status + " " + url);
    } else if (result.status >= 400) {
      missing.push(url + " HTTP " + result.status + " (" + urls.get(url).join(", ") + ")");
      console.error("FAIL " + result.status + " " + url);
    } else {
      console.log("OK " + result.status + " " + url);
    }
  }

  if (missing.length) {
    console.error(missing.length + " external link(s) returned 404/410 or another hard error");
    process.exit(1);
  }
  console.log(
    "Checked " +
      list.length +
      " external URL(s); " +
      blocked.length +
      " blocked or rate-limited (not treated as 404)."
  );
}

main().catch(function (err) {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
