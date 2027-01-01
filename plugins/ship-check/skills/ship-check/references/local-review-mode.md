# Local review mode

Read this when the ship-check skill runs in local review mode. Every section it names is
in that skill.

## Behavior changes from PR mode

| Aspect | PR mode | Local mode |
|--------|---------|------------|
| Review range | `REVIEW_BASE...HEAD`, with REVIEW_BASE the merge base of the PR's base branch | `REVIEW_BASE...HEAD`, with REVIEW_BASE resolved as in "Before starting" step 2 |
| Dispatch prompts | Reference PR number and branch | Reference commit range and branch |
| Phase 6 (pr-monitor) | Runs | Skipped — no PR to monitor |
| Comment mode | Posts inline PR review comments | Not available (no PR) |
| Findings | Edit/commit/push (default) or PR comments | On `main` or a detached HEAD: report only (implies `--report`). On a branch: edit and commit (prose through "Decide the prose proposals"), pushed by "Push the fixes", unless `--report` is set. |
| Delta review | Tracks PR head | Not applicable |
| Design pass | First pass after Phase 5, final pass before the first merge-ready verdict | First pass only (no Phase 6); report only on `main` or a detached HEAD |
| Tool-definition re-review | Before each merge-ready verdict | On a branch, once before the summary when triage fixed tool text; none on `main` or a detached HEAD |
| Docs re-review | Before each merge-ready verdict | On a branch, once before the summary when triage committed a document fix; none on `main` or a detached HEAD |
| Left-out findings | Judged before the verdict, two runs at most | On a branch, judged after the docs review's fixes, before the re-reviews, the security checkpoint and the push; none on `main` or a detached HEAD |
| Security audit | Conditional checkpoint and readiness rechecks | Same checkpoint; recheck affected coverage before a local ship verdict, including in report-only mode |
| Verification | Last in Phase 6 | Gate classification only, with `git rev-parse HEAD` as the head and REVIEW_BASE as the base; no deploy |

## Dispatch prompt changes

Replace PR references in each phase dispatch:

- `PR #<number>` → `commits <review-base-short>..<head-short>`, the short SHAs of
  REVIEW_BASE and HEAD
- `branch <branch>` → `branch <branch>` (unchanged if on a branch), `main` (if reviewing main directly), or `detached HEAD at <short SHA>`
- Add: `LOCAL MODE: Report all findings to the orchestrator. Do not post PR comments.`
- Keep the `Base: <REVIEW_BASE>` line. Agents take their diff from it; the
  `commits` range only labels the review.
