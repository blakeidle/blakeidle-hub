"use strict";

const fs = require("fs");
const path = require("path");

const root = fs.realpathSync(path.resolve(__dirname, "..", ".."));
const skipDirs = new Set([".git", "node_modules", "_site"]);

function walk(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const child = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(child, files);
      continue;
    }
    if (entry.isFile() && (entry.name.endsWith(".html") || entry.name.endsWith(".js"))) {
      files.push(child);
    }
  }
}

function allowedTarget(url) {
  return (
    /^https:\/\/hub\.blakeidle\.com(\/|$)/.test(url) ||
    /^https:\/\/blakeidle\.com(\/|$)/.test(url)
  );
}

const files = [];
walk(root, files);
const failures = [];

for (const file of files) {
  const rel = path.relative(root, file);
  const text = fs.readFileSync(file, "utf8");
  const refresh = text.match(/<meta[^>]*http-equiv=["']refresh["'][^>]*>/gi) || [];
  refresh.forEach(function (tag) {
    const m = tag.match(/url\s*=\s*([^"'>\s]+)|url\s*=\s*["']([^"']+)["']/i);
    const target = m ? m[1] || m[2] : "";
    if (!target) {
      failures.push(rel + ": meta refresh missing url");
      return;
    }
    if (/^http:\/\//i.test(target) || /github\.io/i.test(target) || !allowedTarget(target)) {
      failures.push(rel + ": meta refresh target must be https on blakeidle.com or hub.blakeidle.com: " + target);
    }
  });

  const jsTargets = [];
  const re = /(?:location\.replace|location\.href\s*=|window\.location(?:\.href)?\s*=)\s*\(?\s*["']([^"']+)["']/g;
  let match;
  while ((match = re.exec(text))) jsTargets.push(match[1]);
  jsTargets.forEach(function (target) {
    if (/^https?:\/\//i.test(target) || /github\.io/i.test(target)) {
      if (/^http:\/\//i.test(target) || /github\.io/i.test(target) || !allowedTarget(target)) {
        failures.push(rel + ": JS redirect target must be https on blakeidle.com or hub.blakeidle.com: " + target);
      }
    }
  });
}

if (failures.length) {
  failures.forEach(function (item) {
    console.error("FAIL " + item);
  });
  process.exit(1);
}

console.log("Redirect stubs use https canonical hosts.");
