"use strict";

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const skipDirs = new Set([".git", "node_modules", "_site"]);

// Client-side or generated routes that are not files on disk.
const knownNonStaticRoutes = new Set([]);

const ATTR_RE =
  /\b(?:href|src|action|poster|formaction)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
const SRCSET_RE = /\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function walkHtml(dir, files) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) {
        walkHtml(path.join(dir, entry.name), files);
      }
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".html")) {
      files.push(path.join(dir, entry.name));
    }
  }
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function isTemplatePlaceholder(value) {
  return (
    value.includes("{{") ||
    value.includes("}}") ||
    value.includes("${") ||
    value.includes("<%") ||
    value.includes("%>") ||
    value.includes("{%") ||
    value.includes("%}")
  );
}

function shouldSkip(raw) {
  const value = raw.trim();
  if (!value) return true;
  if (value.startsWith("#")) return true;
  if (isTemplatePlaceholder(value)) return true;
  const lower = value.toLowerCase();
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("//") ||
    lower.startsWith("mailto:") ||
    lower.startsWith("tel:") ||
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("blob:") ||
    lower.startsWith("sms:")
  ) {
    return true;
  }
  return false;
}

function stripIgnoredRegions(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, function (block) {
      const open = block.match(/^<script\b[^>]*>/i);
      return open ? open[0] + "</script>" : "";
    })
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
}

function collectUrls(html) {
  const urls = [];
  let match;
  ATTR_RE.lastIndex = 0;
  while ((match = ATTR_RE.exec(html))) {
    urls.push(match[1] || match[2] || match[3] || "");
  }
  SRCSET_RE.lastIndex = 0;
  while ((match = SRCSET_RE.exec(html))) {
    const srcset = match[1] || match[2] || "";
    srcset.split(",").forEach(function (part) {
      const url = part.trim().split(/\s+/)[0];
      if (url) urls.push(url);
    });
  }
  return urls;
}

function insideRoot(absPath) {
  const relative = path.relative(root, absPath);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function readRepoHtml(filePath) {
  const resolved = path.resolve(filePath);
  if (!insideRoot(resolved) || !resolved.endsWith(".html")) {
    throw new Error("Refusing to read HTML outside the repository: " + filePath);
  }
  return fs.readFileSync(resolved, "utf8");
}

function candidatePaths(absPath) {
  const candidates = [absPath];
  if (!path.extname(absPath)) {
    candidates.push(absPath + ".html");
  }
  candidates.push(path.join(absPath, "index.html"));
  return candidates;
}

function resolves(absPath) {
  for (const candidate of candidatePaths(absPath)) {
    if (!insideRoot(candidate)) continue;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return true;
    }
  }
  return false;
}

function routeKey(urlPath) {
  if (!urlPath.startsWith("/")) return urlPath;
  if (urlPath.length > 1 && urlPath.endsWith("/")) {
    return urlPath.slice(0, -1);
  }
  return urlPath;
}

const htmlFiles = [];
walkHtml(root, htmlFiles);
htmlFiles.sort();

const failures = [];
let checked = 0;

for (const file of htmlFiles) {
  const rel = path.relative(root, file);
  const html = stripIgnoredRegions(readRepoHtml(file));
  for (const raw of collectUrls(html)) {
    const decoded = decodeEntities(raw).trim();
    if (shouldSkip(decoded)) continue;

    const withoutHash = decoded.split("#")[0];
    const withoutQuery = withoutHash.split("?")[0];
    if (!withoutQuery) continue;

    let urlPath;
    try {
      urlPath = decodeURIComponent(withoutQuery);
    } catch (err) {
      failures.push(rel + ": invalid URL encoding in " + decoded);
      continue;
    }

    if (knownNonStaticRoutes.has(urlPath) || knownNonStaticRoutes.has(routeKey(urlPath))) {
      continue;
    }

    const absPath = urlPath.startsWith("/")
      ? path.join(root, urlPath)
      : path.resolve(path.dirname(file), urlPath);

    checked += 1;
    if (!insideRoot(absPath) || !resolves(absPath)) {
      failures.push(rel + ": " + decoded);
    }
  }
}

if (failures.length) {
  failures.forEach(function (item) {
    console.error("FAIL missing local link " + item);
  });
  console.error(failures.length + " local HTML link(s) did not resolve");
  process.exit(1);
}

console.log(
  "Resolved " + checked + " local HTML link(s) across " + htmlFiles.length + " file(s)."
);
