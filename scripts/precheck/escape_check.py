#!/usr/bin/env python3
"""HTML-escaping check for dynamic values written into HTML sinks.

Flags uses of innerHTML, outerHTML, insertAdjacentHTML, document.write and
document.writeln whose value is built from dynamic data that is not passed
through a known escaping helper.

Heuristic (not a full parser):
  1. Find each sink and read its statement (up to the ';' at depth 0).
  2. Take the assigned value (or the HTML argument for the call forms).
  3. Blank out string literals; for template literals keep the ${...} parts.
  4. Remove calls to escaping helpers (esc(...), escapeHtml(...), ...),
     including everything inside their parentheses.
  5. If any identifier is left and the value is dynamic (concatenation,
     interpolation, or a bare variable), report it.

Reviewed exceptions go in the allowlist (default .precheck/escape-allowlist.txt).
Each entry is "<path> <sha256 of the whitespace-normalised statement>".
If the statement is edited, its hash changes and it is flagged again.

Output: one JSON object per line on stdout.
Exit: 0 = no unreviewed findings, 1 = findings, 2 = usage/internal error.
With --list-all, print every finding including allowlisted ones (for baselining).
"""
import hashlib
import json
import os
import re
import sys

SKIP_DIRS = {".git", "node_modules", "_site", ".precheck"}
EXTS = (".html", ".htm", ".js", ".mjs")
SINK = re.compile(
    r"(?:\.(innerHTML|outerHTML)\s*\+?=(?!=)"
    r"|(\.insertAdjacentHTML|document\.writeln?)\s*\()"
)
DEFAULT_HELPERS = ["esc", "escapeHtml", "escapeHTML", "escapeAttr", "encodeURIComponent", "encodeURI"]
KEYWORDS = {
    "true", "false", "null", "undefined", "function", "return", "var", "let",
    "const", "new", "typeof", "if", "else", "this", "in", "of", "void",
}


def norm(stmt):
    return " ".join(stmt.split())


def fingerprint(stmt):
    return hashlib.sha256(norm(stmt).encode("utf-8")).hexdigest()


def read_statement(text, pos):
    i, depth, n = pos, 0, len(text)
    while i < n:
        c = text[i]
        if c in "\"'`":
            q = c
            i += 1
            while i < n and text[i] != q:
                if text[i] == "\\":
                    i += 1
                i += 1
        elif c in "([{":
            depth += 1
        elif c in ")]}":
            if depth == 0:
                break
            depth -= 1
        elif c == ";" and depth == 0:
            break
        i += 1
    return text[pos:i]


def strip_strings(s):
    """Return (code with literals blanked, list of literal contents)."""
    out, lits = [], []
    i, n = 0, len(s)
    while i < n:
        c = s[i]
        if c in "\"'`":
            q, j, buf = c, i + 1, ""
            while j < n and s[j] != q:
                if s[j] == "\\":
                    buf += s[j:j + 2]
                    j += 2
                    continue
                if q == "`" and s[j:j + 2] == "${":
                    depth, k = 1, j + 2
                    start = k
                    while k < n and depth:
                        if s[k] == "{":
                            depth += 1
                        elif s[k] == "}":
                            depth -= 1
                        k += 1
                    out.append(" " + s[start:k - 1] + " ")
                    j = k
                    continue
                buf += s[j]
                j += 1
            lits.append(buf)
            out.append(" LIT ")
            i = j + 1
            continue
        out.append(c)
        i += 1
    return "".join(out), lits


def remove_calls(code, names):
    res = code
    while True:
        hit = None
        for m in re.finditer(r"\b([A-Za-z_$][\w$]*)\s*\(", res):
            if m.group(1) in names:
                hit = m
                break
        if not hit:
            return res
        depth, k = 0, hit.end() - 1
        while k < len(res):
            if res[k] == "(":
                depth += 1
            elif res[k] == ")":
                depth -= 1
                if depth == 0:
                    break
            k += 1
        res = res[:hit.start()] + " SAFE " + res[k + 1:]


BUILTINS = {
    "Math", "Array", "Object", "JSON", "Number", "String", "Boolean", "Date",
    "parseInt", "parseFloat", "isNaN",
}


PARAM_LIST = re.compile(r"\($")


def _in_function_params(code, pos):
    """True if pos is inside the (...) that follows the keyword 'function'."""
    open_paren = code.rfind("(", 0, pos)
    if open_paren == -1:
        return False
    close_paren = code.find(")", pos)
    if close_paren == -1 or code.find(")", open_paren, pos) != -1:
        return False
    head = code[:open_paren].rstrip()
    if head.endswith("function"):
        return True
    # arrow function parameters: (...) =>
    return code[close_paren + 1:].lstrip().startswith("=>")


ITER_CALL = re.compile(r"\.\s*(map|filter|forEach|flatMap|slice|sort|reduce|some|every|find|keys|values|entries)\s*\(")


def dynamic_ids(code):
    """Identifiers that could carry data. Drops keywords, method names after a
    dot (x.map, x.join), and built-in globals (Math, Array, ...)."""
    out = []
    for m in re.finditer(r"[A-Za-z_$][\w$]*", code):
        name = m.group(0)
        before = code[:m.start()].rstrip()
        if before.endswith("."):
            continue
        after = code[m.end():].lstrip()
        if ITER_CALL.match(after):
            continue  # collection being iterated, e.g. items.map(...)
        if name in KEYWORDS or name in BUILTINS or name in ("LIT", "SAFE"):
            continue
        if PARAM_LIST.search(before + "("):
            # inside a function parameter list: function (x, i) or (x, i) =>
            tail = code[m.end():]
            close = tail.find(")")
            if close != -1 and "=>" in tail[close:close + 4] or before.rstrip().endswith("function") or _in_function_params(code, m.start()):
                continue
        out.append(name)
    return out


def load_allowlist(path):
    entries = set()
    helpers = list(DEFAULT_HELPERS)
    if path and os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            for raw in fh:
                line = raw.strip()
                if not line or line.startswith("#"):
                    continue
                if line.startswith("helper:"):
                    helpers.append(line.split(":", 1)[1].strip())
                    continue
                parts = line.split()
                if len(parts) >= 2:
                    entries.add((parts[0], parts[1]))
    return entries, set(helpers)


def scan(root, allow_path, list_all=False):
    allowed, helpers = load_allowlist(allow_path)
    findings, allowlisted = [], 0
    for dp, dn, fn in os.walk(root):
        dn[:] = sorted(d for d in dn if d not in SKIP_DIRS)
        for f in sorted(fn):
            if not f.endswith(EXTS):
                continue
            p = os.path.join(dp, f)
            rel = os.path.relpath(p, root).replace(os.sep, "/")
            if rel.startswith("tests/precheck/fixtures/"):
                continue
            with open(p, encoding="utf-8", errors="replace") as fh:
                text = fh.read()
            for m in SINK.finditer(text):
                stmt = read_statement(text, m.start())
                if m.group(1):
                    rhs = stmt.split("=", 1)[1] if "=" in stmt else stmt
                else:
                    rhs = stmt[stmt.find("(") + 1:]
                    if m.group(2) == ".insertAdjacentHTML" and "," in rhs:
                        rhs = rhs.split(",", 1)[1]
                code, _ = strip_strings(rhs)
                dynamic = (("+" in code) or ("${" in rhs)
                           or ("LIT" not in code and re.search(r"[A-Za-z_$]", code) is not None))
                if not dynamic:
                    continue
                rest = remove_calls(code, helpers)
                ids = sorted(set(dynamic_ids(rest)))
                if not ids:
                    continue
                fp = fingerprint(stmt)
                is_allowed = (rel, fp) in allowed
                if is_allowed:
                    allowlisted += 1
                    if not list_all:
                        continue
                findings.append({
                    "path": rel,
                    "line": text[:m.start()].count("\n") + 1,
                    "sink": m.group(1) or m.group(2).lstrip("."),
                    "fingerprint": fp,
                    "unescaped": ids[:8],
                    "statement": norm(stmt)[:160],
                    "allowlisted": is_allowed,
                })
    return findings, allowlisted


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    list_all = "--list-all" in argv
    root = args[0] if args else "."
    allow = args[1] if len(args) > 1 else os.path.join(root, ".precheck", "escape-allowlist.txt")
    findings, allowlisted = scan(root, allow, list_all)
    for f in findings:
        print(json.dumps(f, sort_keys=True))
    unreviewed = [f for f in findings if not f["allowlisted"]]
    print(json.dumps({"summary": True, "unreviewed": len(unreviewed), "allowlisted": allowlisted}))
    return 1 if unreviewed else 0


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as exc:  # pragma: no cover
        print(json.dumps({"error": str(exc)}))
        sys.exit(2)
