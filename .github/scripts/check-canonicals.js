"use strict";

const fs = require("fs");
const path = require("path");

const root = fs.realpathSync(path.resolve(__dirname, "..", ".."));
const skipDirs = new Set([".git", "node_modules", "_site"]);
const HOST = "https://hub.blakeidle.com";

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(child, files);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".html")) files.push(child);
  }
}

function expectedCanonical(file) {
  const rel = path.relative(root, file).replace(/\\/g, "/");
  if (rel === "404.html" || rel === "index.html") return HOST + "/";
  if (rel.endsWith("/index.html")) return HOST + "/" + rel.slice(0, -"index.html".length);
  return HOST + "/" + rel;
}

const files = [];
walk(root, files);
files.sort();

const failures = [];
for (const file of files) {
  const rel = path.relative(root, file);
  const html = fs.readFileSync(file, "utf8");
  const match = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
  if (!match) {
    failures.push(rel + ": missing canonical");
    continue;
  }
  const href = match[1];
  const expected = expectedCanonical(file);
  if (href !== expected) {
    failures.push(rel + ": canonical " + href + " should be " + expected);
  }
  if (!/^https:\/\/(hub\.)?blakeidle\.com\//.test(href) && href !== "https://blakeidle.com/" && href !== "https://hub.blakeidle.com/") {
    failures.push(rel + ": canonical is not an https blakeidle.com URL: " + href);
  }
  if (/http:\/\//i.test(href) || /github\.io/i.test(href)) {
    failures.push(rel + ": canonical uses http or github.io: " + href);
  }
}

if (failures.length) {
  failures.forEach(function (item) {
    console.error("FAIL " + item);
  });
  process.exit(1);
}

console.log("Canonical URLs are present and https on " + files.length + " HTML file(s).");
