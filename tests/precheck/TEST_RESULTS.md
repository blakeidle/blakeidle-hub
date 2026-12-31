# Precheck test results (DRAFT)

Run on the box, Dec 30, 2026 (ET). Command: `bash tests/precheck/run-tests.sh`.

## With the free tools installed
Tools: lychee 0.25.0, semgrep 1.190.0, gitleaks 8.30.1, zizmor 1.34.0, node v24.24.0, Python 3.13.5.

```
== precheck tests (tools: lychee=yes, semgrep=yes, gitleaks=yes, zizmor=yes)
PASS  good fixture passes (exit 0)
PASS  manifest has result, tree hash, file sha256 and all checks
PASS  manifest tree hash matches the git tree
PASS  unescaped dynamic innerHTML/insertAdjacentHTML fails (exit 1)
PASS  allowlisted escape findings pass
PASS  edited allowlisted statement is flagged again
PASS  broken internal link fails (exit 1)
PASS  leaked token fails secret scan (exit 1)
PASS  eval() fails static check (exit 1)
PASS  missing lychee/semgrep/gitleaks/zizmor are skipped with free install hints (skipped=2)
PASS  verify accepts identical manifests
PASS  verify fails when a file changed after the local check
PASS  verify exits 2 when the committed manifest is missing
PASS  pre-push blocks when precheck fails
PASS  pre-push notes an uncommitted manifest while the draft is under review
PASS  pre-push allows a passing tree with committed manifest
PASS  pre-push skips branch deletions
== 17 passed, 0 failed
```

## With no optional tools installed (fallback rules)
PATH limited to bash, git, python3, node and core utilities.

```
== precheck tests (tools: lychee=no, semgrep=no, gitleaks=no, zizmor=no)
PASS  good fixture passes (exit 0)
PASS  manifest has result, tree hash, file sha256 and all checks
PASS  manifest tree hash matches the git tree
PASS  unescaped dynamic innerHTML/insertAdjacentHTML fails (exit 1)
PASS  allowlisted escape findings pass
PASS  edited allowlisted statement is flagged again
PASS  broken internal link fails (exit 1)
PASS  leaked token fails secret scan (exit 1)
PASS  eval() fails static check (exit 1)
PASS  missing lychee/semgrep/gitleaks/zizmor are skipped with free install hints (skipped=2)
PASS  verify accepts identical manifests
PASS  verify fails when a file changed after the local check
PASS  verify exits 2 when the committed manifest is missing
PASS  pre-push blocks when precheck fails
PASS  pre-push notes an uncommitted manifest while the draft is under review
PASS  pre-push allows a passing tree with committed manifest
PASS  pre-push skips branch deletions
== 17 passed, 0 failed
```

## Runs on copies of the repo

```
main 5a2d077 + draft files:
  warn  workflows (zizmor: 20 finding(s); warning only, set PRECHECK_ZIZMOR_BLOCK=1 to fail)
precheck: manifest written to .precheck/manifest.json (tree f49d1527a7486ae35902d22f82681af61a1f5571)
precheck: PASS
PR #41 branch 01a35be + draft files (read-only copy, PR not touched):
  warn  workflows (zizmor: 29 finding(s); warning only, set PRECHECK_ZIZMOR_BLOCK=1 to fail)
precheck: manifest written to .precheck/manifest.json (tree 5d7d643f26957ef98de46f0c23d9aaf7eaefa97f)
precheck: PASS
```

One full run on the main copy took about 6.5 seconds.

Not tested: the GitHub Actions workflow itself, because it only runs after a push. It was linted with zizmor 1.34.0: no findings.
