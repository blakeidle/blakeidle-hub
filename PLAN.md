# Plan: local pre-push self-check layer (DRAFT)

Status: draft for review. Nothing here is merged or live. PR #41 is not touched.
Scope: blakeidle/blakeidle-hub. Goal: catch issues on the local copy right before a push, so a broken laptop screen does not cost about 15 minutes of login, CI wait and re-login per change.

Labels used below:
- **DATA**: something read from a file or page, with its source.
- **INFERENCE**: a conclusion or judgment drawn from the data.

## 1. Step-by-step breakdown

1. **Read what CI runs today.**
   - DATA: On `main` (5a2d077), `.github/workflows/pr-checks.yml` runs `node .github/scripts/run-existing-tests.js`, `check-js-syntax.js`, `check-cname.js`, `check-html-links.js` and `check-secrets.js`.
   - DATA: On `main`, `.github/workflows/codeql.yml` runs CodeQL for `actions` and `javascript-typescript`. `.github/workflows/jekyll-gh-pages.yml` deploys Pages on pushes to `main`.
   - DATA: On the PR #41 branch `cursor/wire-refresh-canonical-https-379a` (01a35be), CI also has `.github/workflows/link-check.yml` (Lychee plus `check-canonicals.js`, `check-redirects.js`, `check-external-links.js`) and `.github/workflows/refresh-wire.yml` (daily Wire refresh in Node). `pr-checks.yml` there also runs the canonical and redirect checks.
   - INFERENCE: "the same checks the CI runs" means the repo's own Node scripts first, then Lychee, then a CodeQL-like static pass, then secrets.
2. **Run those same scripts locally** (`scripts/precheck.sh`, step "ci-scripts"). Each script is run only if it exists, so the draft works on `main` and on the PR #41 branch.
3. **Add the HTML escaping check** (`scripts/precheck/escape_check.py`). It flags `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write` and `document.writeln` when the value is built from dynamic data that does not pass through `esc()`, `escapeHtml()` or a similar helper. Reviewed exceptions go in `.precheck/escape-allowlist.txt`.
   - DATA: The PR #41 branch has 88 uses of these sinks across its HTML and JS files (counted with ripgrep).
   - DATA: With the baseline allowlist, the checker reports 0 unreviewed sinks on `main` and on the PR #41 branch. The baseline holds 74 entries, the union of both trees.
   - INFERENCE: The baseline entries are **not reviewed yet**. They only stop old code from blocking every push. Each entry is tied to a hash of its statement, so editing that statement flags it again.
4. **Check links.** Lychee runs with `--offline --root-dir .` for internal links, and with `--online` it also checks external links. If Lychee is missing, the repo's `check-html-links.js` is used, or a small built-in checker if that script is absent.
5. **Run CodeQL-like static patterns.** Semgrep CE with the free `p/javascript` community rules runs if installed, and the built-in grep rules (`eval`, `new Function`, `document.write`, `javascript:` URLs) always run.
   - DATA: Semgrep 1.190.0 with `p/javascript` reported 7 `raw-html-concat` warnings in `gods-kingdom/js/app.js` and did not report a fixture containing `eval(code)`.
   - INFERENCE: Semgrep alone is not enough locally, so the grep rules stay on. The 7 existing warnings are listed in `.precheck/static-baseline.txt` and are not reviewed yet.
   - INFERENCE: CodeQL does data-flow analysis that neither Semgrep community rules nor grep fully match. The local pass is an early filter, not a replacement. CodeQL still runs in CI.
6. **Scan for secrets.** Gitleaks runs if installed, otherwise built-in regexes that mirror `.github/scripts/check-secrets.js`. The repo's own `check-secrets.js` also runs in step 2.
   - DATA: Gitleaks flagged `.precheck/manifest.json` as `generic-api-key` because sha256 hashes look random. `.precheck/gitleaks.toml` extends the default rules and skips the generated manifest files.
7. **Audit workflows with zizmor** if installed.
   - DATA: zizmor 1.34.0 reports 20 findings on `main` and 29 on the PR #41 branch, mostly `unpinned-uses`.
   - INFERENCE: Making zizmor fail the run would block every push until the existing workflows are pinned, so zizmor findings are warnings unless `PRECHECK_ZIZMOR_BLOCK=1`.
   - UPDATE: the existing workflows on this branch are now pinned and hardened, and zizmor reports 0 findings, so zizmor findings now fail the run by default. Set `PRECHECK_ZIZMOR_BLOCK=0` to make them warnings again.
8. **Write the manifest** `.precheck/manifest.json`: the git tree hash of the working tree without the manifest files, a sha256 for each checked file, each check's status and tool version, and the overall result.
   - INFERENCE: The manifest leaves out timestamps and the HEAD commit, because both change between the local run and the commit and would cause false drift.
9. **Hook it to pre-push** (`hooks/pre-push`, enabled with `git config core.hooksPath hooks`). It blocks the push if the check fails, and blocks it if a committed manifest changed after the last commit.
10. **Cross-check in CI** (`.github/workflows/precheck-verify.yml`). CI re-runs the same script and `scripts/precheck/verify_manifest.py` compares the result with the committed manifest. It fails on drift in the result, the tree hash, file hashes or check statuses.
    - DATA: The workflow sets `permissions: contents: read` and pins `actions/checkout` to `3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1). zizmor reports no findings on it.
    - INFERENCE: While the manifest is not committed, this workflow would fail on "manifest missing". Keep it off required checks until the draft is reviewed.
11. **Hand post-merge checks to the bot layer** (`bot-digest/DIGEST_SPEC.md`): confirm the merge landed, checks are green, the Pages deploy matches, and there is no drift. It produces a digest of 5 lines or fewer. Spec only; nothing is posted.

## 2. Weighted trade-offs

Scores are 1 (poor) to 5 (best). Weights add up to 1.00.

| Criterion | Weight | Why this weight |
|---|---|---|
| Works without a good screen | 0.35 | DATA: Blake's laptop screen is broken, and each round trip costs about 15 minutes. INFERENCE: this is the main reason for the layer. |
| Matches CI | 0.30 | INFERENCE: a local pass only saves a round trip if it predicts the CI result. |
| Zero cost | 0.20 | DATA: Blake said not to subscribe to or enable anything paid. |
| Speed | 0.15 | INFERENCE: the check runs before every push, so it should finish in seconds. |

| Option | Screen (0.35) | Matches CI (0.30) | Zero cost (0.20) | Speed (0.15) | Weighted score |
|---|---|---|---|---|---|
| A. pre-commit framework (`.pre-commit-config.yaml`) | 3 | 3 | 5 | 3 | 3.60 |
| B. Plain git hook with inline checks | 4 | 3 | 5 | 5 | 4.05 |
| C. Single script `scripts/precheck.sh` + thin `hooks/pre-push` that calls it (**chosen**) | 5 | 5 | 5 | 4 | **4.85** |

Score notes (all INFERENCE):
- **A. pre-commit framework**: free and open source, but it needs a Python install step and downloads hook environments on first use. It runs on staged files at commit time, not on the full working tree right before a push. Its output is aimed at a terminal.
- **B. Plain git hook**: fast and free, but the checks live inside `.git/hooks` or a hooks folder and are easy to skip or lose. CI cannot easily re-run the same logic, so source and execution drift apart.
- **C. Single script plus thin hook**: one command gives one short pass/fail summary per check, which a screen reader or a phone can read. CI runs the exact same file, so the cross-check compares like with like. It can also be run by hand at any time. It is slightly slower than B because it writes the manifest.

## 3. Provenance summary

| Statement | Label | Source |
|---|---|---|
| main CI steps | DATA | `.github/workflows/pr-checks.yml` on main 5a2d077 |
| CodeQL languages | DATA | `.github/workflows/codeql.yml` |
| Lychee args used in CI | DATA | `.github/workflows/link-check.yml` on 01a35be (`--root-dir .`, accept list) |
| Secret patterns | DATA | `.github/scripts/check-secrets.js` |
| zizmor counts 20 / 29 | DATA | zizmor 1.34.0 run locally on each tree |
| Semgrep 7 warnings | DATA | semgrep 1.190.0 `p/javascript` run locally |
| Lychee offline passes on both trees | DATA | lychee 0.25.0 run locally |
| Test results | DATA | `tests/precheck/TEST_RESULTS.md` |
| Scores and weights | INFERENCE | judgment, explained in section 2 |
| Baseline entries are safe | not claimed | INFERENCE: they are unreviewed |

## 4. How to use (once reviewed)

```
git config core.hooksPath hooks     # optional: run automatically before each push
bash scripts/precheck.sh            # run by hand; add --online to check external links
bash tests/precheck/run-tests.sh    # run the tests
```

Free installs, only if wanted: lychee, gitleaks and zizmor release binaries from GitHub, and `pipx install semgrep` or `uv tool install semgrep`. No sign-ups.

## 5. Open points for Blake

- Review the 74 baseline escape entries and the 7 semgrep baseline warnings, or decide to fix them.
- Decide whether zizmor should block, and whether to pin existing workflow actions.
- Decide whether `.precheck/manifest.json` should be committed. The CI cross-check needs it committed.
- Executable bit: the push tool saved `scripts/precheck.sh` and `hooks/pre-push` as mode 100644, and no available connector can set a file mode. Every caller (the hook, the CI workflow, the tests and this plan) runs them through `bash`, so the mode does not matter for those. Git itself only starts a hook if it is executable, so to restore the bit on the branch, run once and commit: `git update-index --chmod=+x hooks/pre-push scripts/precheck.sh`.
