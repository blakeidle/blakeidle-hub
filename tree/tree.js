(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var data = window.TREE_DATA;
  if (!data) return;

  var svg = document.getElementById("treeSvg");
  var titleEl = document.getElementById("treeTitle");
  var subEl = document.getElementById("treeSub");
  var detail = document.getElementById("detailPanel");
  var detailTitle = document.getElementById("detailTitle");
  var detailList = document.getElementById("detailList");
  var search = document.getElementById("treeSearch");
  var downloadBtn = document.getElementById("downloadSvg");
  var statusEl = document.getElementById("treeStatus");
  var tabs = document.querySelectorAll("[data-tree]");

  var currentId = "hub";
  var selected = { kind: "root", cat: null, sub: null };
  var query = "";

  function mk(name, attrs) {
    var el = document.createElementNS(NS, name);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, attrs[k]);
      });
    }
    return el;
  }

  function countEntries(list) {
    return list ? list.length : 0;
  }

  function subCount(sub) {
    return countEntries(sub.entries);
  }

  function catCount(cat) {
    return cat.subtopics.reduce(function (n, sub) {
      return n + subCount(sub);
    }, 0);
  }

  function treeCount(tree) {
    return tree.categories.reduce(function (n, cat) {
      return n + catCount(cat);
    }, 0);
  }

  function subtopicCount(tree) {
    return tree.categories.reduce(function (n, cat) {
      return n + cat.subtopics.length;
    }, 0);
  }

  function matches(text) {
    if (!query) return true;
    return String(text || "").toLowerCase().indexOf(query) !== -1;
  }

  function entryMatches(entry) {
    return matches(entry.name) || matches(entry.desc) || matches(entry.href);
  }

  function subMatches(sub) {
    if (matches(sub.name)) return true;
    return sub.entries.some(entryMatches);
  }

  function catMatches(cat) {
    if (matches(cat.name)) return true;
    return cat.subtopics.some(subMatches);
  }

  function bezier(x1, y1, x2, y2) {
    var mx = (x1 + x2) / 2;
    return "M" + x1 + " " + y1 + " C" + mx + " " + y1 + ", " + mx + " " + y2 + ", " + x2 + " " + y2;
  }

  function pillWidth(label, count, minW, extra) {
    var text = String(label).length * 7.1 + String(count).length * 8 + extra;
    return Math.max(minW, Math.min(280, text));
  }

  function currentTree() {
    return data[currentId];
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function renderDetail(tree) {
    detailList.innerHTML = "";
    var heading = tree.root;
    var entries = [];
    if (selected.kind === "cat" && selected.cat) {
      heading = selected.cat.name;
      selected.cat.subtopics.forEach(function (sub) {
        sub.entries.forEach(function (entry) {
          if (!query || matches(selected.cat.name) || matches(sub.name) || entryMatches(entry)) {
            entries.push(entry);
          }
        });
      });
    } else if (selected.kind === "sub" && selected.sub) {
      heading = selected.sub.name;
      selected.sub.entries.forEach(function (entry) {
        if (!query || matches(selected.cat.name) || matches(selected.sub.name) || entryMatches(entry)) {
          entries.push(entry);
        }
      });
    } else {
      tree.categories.forEach(function (cat) {
        cat.subtopics.forEach(function (sub) {
          sub.entries.forEach(function (entry) {
            if (!query || entryMatches(entry) || matches(sub.name) || matches(cat.name)) entries.push(entry);
          });
        });
      });
    }
    detailTitle.textContent = heading + " · " + entries.length + " " + tree.unit;
    if (!entries.length) {
      var empty = document.createElement("p");
      empty.className = "small-muted mb-0";
      empty.textContent = "No matching pages in this branch.";
      detailList.appendChild(empty);
      return;
    }
    var ul = document.createElement("ul");
    ul.className = "detail-list";
    entries.forEach(function (entry) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = entry.href;
      a.textContent = entry.name;
      var p = document.createElement("p");
      p.className = "small-muted mb-0";
      p.textContent = entry.desc;
      li.appendChild(a);
      li.appendChild(p);
      ul.appendChild(li);
    });
    detailList.appendChild(ul);
  }

  function highlight() {
    var nodes = svg.querySelectorAll("[data-kind]");
    Array.prototype.forEach.call(nodes, function (node) {
      var kind = node.getAttribute("data-kind");
      var cat = node.getAttribute("data-cat");
      var sub = node.getAttribute("data-sub");
      var on = false;
      if (selected.kind === "root") on = true;
      else if (selected.kind === "cat") on = cat === selected.cat.id || kind === "root";
      else if (selected.kind === "sub") on = (cat === selected.cat.id && (!sub || sub === selected.sub.id)) || kind === "root";
      node.classList.toggle("is-on", on);
      node.classList.toggle("is-off", !on && selected.kind !== "root");
    });
  }

  function select(kind, cat, sub, keepFocusEl) {
    selected = { kind: kind, cat: cat, sub: sub };
    highlight();
    renderDetail(currentTree());
    if (keepFocusEl && typeof keepFocusEl.focus === "function") {
      keepFocusEl.focus();
    }
    var label = kind === "root" ? currentTree().root : kind === "cat" ? cat.name : sub.name;
    setStatus(label + " selected.");
  }

  function bindActivate(el, kind, cat, sub) {
    el.addEventListener("click", function () {
      select(kind, cat, sub, el);
    });
    el.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        select(kind, cat, sub, el);
      }
    });
  }

  function draw() {
    var tree = currentTree();
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var visibleCats = tree.categories.filter(function (cat) {
      return !query || catMatches(cat);
    });

    var rowH = 36;
    var gap = 10;
    var catGap = 18;
    var y = 28;
    var layout = [];
    visibleCats.forEach(function (cat) {
      var subs = cat.subtopics.filter(function (sub) {
        return !query || subMatches(sub) || matches(cat.name);
      });
      var blockH = Math.max(rowH, subs.length * (rowH + gap) - gap);
      layout.push({ cat: cat, subs: subs, y: y, h: blockH, cy: y + blockH / 2 });
      y += blockH + catGap;
    });
    var height = Math.max(220, y + 12);
    var width = 1080;
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.removeAttribute("width");
    svg.removeAttribute("height");

    var rootCount = treeCount(tree);
    titleEl.textContent = tree.title;
    subEl.textContent = rootCount + " " + tree.unit + ", " + tree.categories.length + " categories, " + subtopicCount(tree) + " subtopics. " + tree.note;

    var rootW = 168;
    var rootH = 52;
    var rootX = 24;
    var rootY = height / 2 - rootH / 2;
    var catX = 250;
    var subX = 560;
    var maxCount = 1;
    tree.categories.forEach(function (cat) {
      cat.subtopics.forEach(function (sub) {
        if (subCount(sub) > maxCount) maxCount = subCount(sub);
      });
    });

    var edges = mk("g", { "aria-hidden": "true" });
    var nodes = mk("g");
    svg.appendChild(edges);
    svg.appendChild(nodes);

    layout.forEach(function (row) {
      var cat = row.cat;
      var catW = pillWidth(cat.name, catCount(cat), 168, 36);
      var catY = row.cy - rowH / 2;
      var path = mk("path", {
        d: bezier(rootX + rootW, rootY + rootH / 2, catX, row.cy),
        fill: "none",
        stroke: cat.color,
        "stroke-width": "2",
        "data-kind": "edge",
        "data-cat": cat.id
      });
      path.setAttribute("class", "tree-edge");
      edges.appendChild(path);

      row.subs.forEach(function (sub, i) {
        var sy = row.y + i * (rowH + gap) + rowH / 2;
        var sp = mk("path", {
          d: bezier(catX + catW, row.cy, subX, sy),
          fill: "none",
          stroke: cat.color,
          "stroke-width": "2",
          "data-kind": "edge",
          "data-cat": cat.id,
          "data-sub": sub.id
        });
        sp.setAttribute("class", "tree-edge");
        edges.appendChild(sp);
      });
    });

    var rootG = mk("g", {
      tabindex: "0",
      role: "button",
      "aria-label": tree.root + ", " + rootCount + " " + tree.unit,
      "data-kind": "root"
    });
    rootG.setAttribute("class", "tree-node root-node");
    rootG.appendChild(mk("rect", {
      x: rootX, y: rootY, width: rootW, height: rootH, rx: 16, ry: 16,
      fill: "#DBEAFE", stroke: "#3B82F6", "stroke-width": "2"
    }));
    var rt = mk("text", { x: rootX + 14, y: rootY + 22, fill: "#101418", "font-size": "14" });
    rt.textContent = tree.root;
    var rc = mk("text", { x: rootX + 14, y: rootY + 40, fill: "#4B5868", "font-size": "12" });
    rc.textContent = rootCount + " " + tree.unit;
    rootG.appendChild(rt);
    rootG.appendChild(rc);
    bindActivate(rootG, "root", null, null);
    nodes.appendChild(rootG);

    layout.forEach(function (row) {
      var cat = row.cat;
      var count = catCount(cat);
      var catW = pillWidth(cat.name, count, 168, 36);
      var catY = row.cy - rowH / 2;
      var g = mk("g", {
        tabindex: "0",
        role: "button",
        "aria-label": cat.name + ", " + count,
        "data-kind": "cat",
        "data-cat": cat.id
      });
      g.setAttribute("class", "tree-node cat-node");
      g.appendChild(mk("rect", {
        x: catX, y: catY, width: catW, height: rowH, rx: 12, ry: 12,
        fill: cat.fill, stroke: cat.border, "stroke-width": "2"
      }));
      var name = mk("text", { x: catX + 12, y: catY + 23, fill: "#101418", "font-size": "13" });
      name.textContent = cat.name;
      var num = mk("text", {
        x: catX + catW - 12, y: catY + 23, fill: "#101418", "font-size": "13", "text-anchor": "end"
      });
      num.textContent = String(count);
      g.appendChild(name);
      g.appendChild(num);
      bindActivate(g, "cat", cat, null);
      nodes.appendChild(g);

      row.subs.forEach(function (sub, i) {
        var n = subCount(sub);
        var barMax = 168;
        var barMin = 36;
        var barW = barMin + Math.round((barMax - barMin) * (n / maxCount));
        var sy = row.y + i * (rowH + gap);
        var sg = mk("g", {
          tabindex: "0",
          role: "button",
          "aria-label": sub.name + " (" + n + ")",
          "data-kind": "sub",
          "data-cat": cat.id,
          "data-sub": sub.id
        });
        sg.setAttribute("class", "tree-node sub-node");
        sg.appendChild(mk("rect", {
          x: subX, y: sy + 6, width: barW, height: 24, rx: 12, ry: 12,
          fill: cat.fill, stroke: cat.border, "stroke-width": "1.5"
        }));
        var lab = mk("text", {
          x: subX + barW + 10, y: sy + 23, fill: "#101418", "font-size": "13"
        });
        lab.textContent = sub.name + " (" + n + ")";
        sg.appendChild(lab);
        bindActivate(sg, "sub", cat, sub);
        nodes.appendChild(sg);
      });
    });

    if (selected.kind === "cat" && selected.cat) {
      var still = visibleCats.filter(function (c) { return c.id === selected.cat.id; })[0];
      selected.cat = still || null;
      if (!still) selected = { kind: "root", cat: null, sub: null };
    }
    if (selected.kind === "sub" && selected.sub) {
      var found = null;
      layout.forEach(function (row) {
        row.subs.forEach(function (s) {
          if (s.id === selected.sub.id) found = { cat: row.cat, sub: s };
        });
      });
      if (found) {
        selected.cat = found.cat;
        selected.sub = found.sub;
      } else {
        selected = { kind: "root", cat: null, sub: null };
      }
    }
    highlight();
    renderDetail(tree);
  }

  function setTree(id) {
    currentId = id;
    selected = { kind: "root", cat: null, sub: null };
    Array.prototype.forEach.call(tabs, function (tab) {
      var on = tab.getAttribute("data-tree") === id;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.classList.toggle("active", on);
    });
    draw();
    setStatus(currentTree().title + " shown.");
  }

  Array.prototype.forEach.call(tabs, function (tab) {
    tab.addEventListener("click", function () {
      setTree(tab.getAttribute("data-tree"));
      tab.focus();
    });
  });

  if (search) {
    search.addEventListener("input", function () {
      query = search.value.trim().toLowerCase();
      draw();
      setStatus(query ? "Filter: " + search.value.trim() : "Filter cleared.");
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      var clone = svg.cloneNode(true);
      clone.setAttribute("xmlns", NS);
      var blob = new Blob([clone.outerHTML], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = currentId + "-subject-tree.svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      downloadBtn.focus();
      setStatus("SVG downloaded.");
    });
  }

  setTree("hub");
})();
