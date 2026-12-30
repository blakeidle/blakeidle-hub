"use strict";

const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "wire", "index.html"), "utf8");
const title = html.match(/<title>The Wire · ([^<]+)<\/title>/);
const h1 = html.match(/<h1 class="display-6 mb-2">The Wire · ([^<]+)<\/h1>/);
const dataMatch = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);

if (!title || !h1 || !dataMatch) {
  console.error("FAIL Wire page is missing title, heading, or data");
  process.exit(1);
}
if (title[1] !== h1[1]) {
  console.error("FAIL Wire title and heading dates differ");
  process.exit(1);
}

const data = JSON.parse(dataMatch[1]);
if (!data.edition || data.edition.titleDate !== title[1]) {
  console.error("FAIL Wire edition date does not match the title");
  process.exit(1);
}
if (!Array.isArray(data.items) || !data.items.length) {
  console.error("FAIL Wire has no items");
  process.exit(1);
}
const ids = new Set();
data.items.forEach(function (item) {
  if (!item.id || ids.has(item.id)) {
    console.error("FAIL Wire item ids must be unique");
    process.exit(1);
  }
  ids.add(item.id);
});

let prev = "0".repeat(64);
data.items.forEach(function (item, i) {
  if (item.prev !== prev) {
    console.error("FAIL hash chain break at item " + i);
    process.exit(1);
  }
  prev = item.hash;
});
if (data.finalHash !== prev) {
  console.error("FAIL final hash does not match the chain head");
  process.exit(1);
}

const share = data.rings.reduce(function (a, r) {
  return a + r.share;
}, 0);
if (Math.abs(share - 1) > 0.0001) {
  console.error("FAIL ring shares do not sum to 1");
  process.exit(1);
}

console.log("Wire edition " + data.edition.titleDate + " has " + data.items.length + " items.");
