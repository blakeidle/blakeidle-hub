#!/usr/bin/env python3
"""Built-in internal link check, used only when lychee is not installed.

Checks href/src/poster/action targets in .html files that point to local files
(relative paths or root-relative paths). External URLs, mailto:, tel:, data:
and javascript: are skipped. Fragments and query strings are ignored.
Directory targets resolve to index.html.
Exit 0 = all internal targets exist, 1 = broken targets.
"""
import os
import re
import sys
from urllib.parse import unquote

JS_CHARS = " 	" + chr(39) + chr(34) + "+;(){}[]"
ATTR = re.compile(r"""\b(?:href|src|poster|action)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))""", re.I)
SKIP_DIRS = {".git", "node_modules", "_site"}
SKIP_PREFIX = ("tests/precheck/fixtures/",)


def main(root):
    broken = 0
    checked = 0
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in SKIP_DIRS]
        for f in fn:
            if not f.endswith(".html"):
                continue
            path = os.path.join(dp, f)
            rel = os.path.relpath(path, root).replace(os.sep, "/")
            if rel.startswith(SKIP_PREFIX):
                continue
            with open(path, encoding="utf-8", errors="replace") as fh:
                text = fh.read()
            for m in ATTR.finditer(text):
                if m.start() > 0 and text[m.start() - 1] == ".":
                    continue  # JS property assignment such as link.href = songUrl
                target = (m.group(1) or m.group(2) or m.group(3) or "").strip()
                if not target or target.startswith("#"):
                    continue
                if any(ch in target for ch in JS_CHARS):
                    continue  # JavaScript expression, not a URL
                if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", target) or target.startswith("//") or "{{" in target or "$" + "{" in target:
                    continue
                clean = unquote(target.split("#", 1)[0].split("?", 1)[0])
                if not clean:
                    continue
                if clean.startswith("/"):
                    dest = os.path.join(root, clean.lstrip("/"))
                else:
                    dest = os.path.join(os.path.dirname(path), clean)
                checked += 1
                if os.path.isdir(dest):
                    dest = os.path.join(dest, "index.html")
                if not os.path.exists(dest):
                    broken += 1
                    line = text[:m.start()].count("\n") + 1
                    print("FAIL missing local link %s:%d: %s" % (rel, line, target))
    print("built-in internal link check: %d checked, %d broken" % (checked, broken))
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
