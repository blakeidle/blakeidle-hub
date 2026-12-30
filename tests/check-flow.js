"use strict";
var fs = require("fs");
var path = require("path");
var root = path.join(__dirname, "..");
var failed = 0;

function check(ok, message) {
  if (!ok) {
    failed += 1;
    console.error("FAIL " + message);
  }
}

var glossary = JSON.parse(fs.readFileSync(path.join(root, "glossary/glossary.json"), "utf8"));
var graph = JSON.parse(fs.readFileSync(path.join(root, "flow/graph.json"), "utf8"));
var ids = {};
check(Array.isArray(glossary) && glossary.length > 0, "glossary is a non-empty array");
glossary.forEach(function (item) {
  check(item.id && item.term && item.definition, "glossary item has id, term, definition");
  check(!ids[item.id], "glossary id unique: " + item.id);
  ids[item.id] = true;
  check(!/https?:\/\//i.test(item.definition), "definition has no URL: " + item.id);
  check(!/blake|elon|idle/i.test(item.term + " " + item.definition), "definition has no personal name: " + item.id);
});

["spark", "gate", "harmonic-mean", "level", "quarter", "respect", "ledger", "artifact", "correlation", "hub", "build-out"].forEach(function (id) {
  check(ids[id], "glossary includes " + id);
});

var nodes = {};
var shapes = { circle: 1, diamond: 1, triangle: 1 };
var colors = { "#3B82F6": 1, "#8B63C9": 1, "#009E73": 1, "#E69F00": 1 };
graph.nodes.forEach(function (node) {
  check(node.id && node.label && node.path, "node has id, label, path");
  check(shapes[node.shape], "node shape is circle, diamond, or triangle: " + node.id);
  check(colors[node.color], "node color is in the palette: " + node.id);
  check(!/blake|elon/i.test(node.label + " " + (node.note || "")), "node has no personal name: " + node.id);
  nodes[node.id] = node;
});
graph.edges.forEach(function (edge) {
  check(nodes[edge.from] && nodes[edge.to], "edge endpoints exist: " + edge.from + " -> " + edge.to);
  var file = fs.readFileSync(path.join(root, edge.source), "utf8");
  var needle = 'href="' + edge.href + '"';
  check(file.indexOf(needle) !== -1, edge.source + " contains " + needle);
});

["share/terms.js", "flow/flow.js", "flow/index.html", "share/terms.css", "flow/flow.css"].forEach(function (rel) {
  var text = fs.readFileSync(path.join(root, rel), "utf8").replace(/http:\/\/www\.w3\.org\/2000\/svg/g, "");
  if (rel === "flow/index.html") {
    text = text.replace(/https:\/\/x\.com\/(?:blakeidle|elonmusk)/g, "");
    text = text.replace(/https:\/\/hub\.blakeidle\.com\/flow\//g, "");
  }
  check(!/https?:\/\//i.test(text), rel + " has no http URL");
  check(!/\beval\s*\(/.test(text), rel + " has no eval");
  check(!/document\.write/.test(text), rel + " has no document.write");
  check(!/[\u{1F300}-\u{1FAFF}]/u.test(text), rel + " has no emoji");
});
var flowJs = fs.readFileSync(path.join(root, "flow/flow.js"), "utf8");
var termsJs = fs.readFileSync(path.join(root, "share/terms.js"), "utf8");
check(flowJs.indexOf("localStorage") !== -1, "ledger uses localStorage");
check(termsJs.indexOf("localStorage") === -1, "definition script does not use localStorage");
check(fs.readFileSync(path.join(root, "CNAME"), "utf8").trim() === "hub.blakeidle.com", "CNAME unchanged");
check(flowJs.indexOf("box-shadow") === -1 && fs.readFileSync(path.join(root, "flow/flow.css"), "utf8").indexOf("box-shadow") === -1, "flow styles add no shadow");

var page = fs.readFileSync(path.join(root, "flow/index.html"), "utf8");
check(page.indexOf("Nothing is sent") !== -1 || page.indexOf("Nothing on this page is sent") !== -1, "page says the chat is local");
check(/font-weight:\s*900/.test(fs.readFileSync(path.join(root, "flow/flow.css"), "utf8")), "extra-heavy weight is used");
check(/font-style:\s*italic/.test(fs.readFileSync(path.join(root, "flow/flow.css"), "utf8")), "italic is used");

if (failed) {
  console.error(failed + " failed");
  process.exit(1);
}
console.log("ok " + glossary.length + " terms, " + graph.nodes.length + " nodes, " + graph.edges.length + " edges");
