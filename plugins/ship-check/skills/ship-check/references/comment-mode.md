# Comment mode

Read this when `--comment` is active, as `SKILL.md`'s "Comment mode (`--comment`)" says: the
behaviour table and the dispatch block before the first dispatch, and "The final summary" when
the pipeline concludes. The clean-tree check, the posting rules and the orchestrator setup stay in
that skill, and every section this file names is in that skill unless it names this file.

## Behavior changes

| Aspect | Default mode | Comment mode |
|--------|-------------|--------------|
| Findings | Phases commit code fixes and return prose proposals; the orchestrator decides the proposals and pushes | Post as inline PR review comments, prose included |
| Fresh-eyes (Phase 2) | Pauses flow into code-quality | Pauses flow into code-quality (no change — fresh-eyes never posts) |
| Phase 6 | Runs (monitoring loop) | Skipped |
| Phase sequencing | Sequential (each sees prior fixes) | Sequential (each sees prior findings to avoid duplicates) |
| Test-audit | Writes missing tests | Reports coverage gaps as comments |
| Design pass | First pass after Phase 5, final pass before the first merge-ready verdict, at most one extra pass offered later; triage may apply small design fixes | First pass only; one PR-level comment with every proposal (see "Design pass"); nothing applied |
| Tool-definition review | Triage, may fix; re-review before each merge-ready verdict | One PR-level comment with the reviewer reports' Defects and Unintended text changes lists (see "Tool-definition review (conditional)"); no re-review |
| Docs review | Triage, may fix claims, homes, order and format; you settle each long passage; other trims go to the user; re-review before each merge-ready verdict | One PR-level comment with the reviewer reports' Findings lists (see "Docs review (conditional)"); no re-review |
| Security audit | Conditional checkpoint after design/tool-definition/docs triage; private triage and fixes before the one push | Same checkpoint, report only; nothing about the audit is posted |
| Verification | Last in Phase 6 before the first merge-ready verdict; deploys and probes (see "Verification (conditional)") | Gate classification only, in the summary; nothing deployed, asked or written |
| Inter-phase triage | Runs `triage-finding` on every flagged finding before any fix of its own and before the next phase; fixes what it returns as `Fix` | Evaluates flagged findings, may post additional comments; `triage-finding` asks nothing |

## Dispatch prompt addition

When `--comment` is active, prepend this block to the posting phases' dispatch
prompts (Phases 1 and 3-5). Phase 2 remains report-only and never posts. The phase
prompt's `PR #<number>` gives the skills their PR_NUMBER. The design,
tool-definition and docs passes keep their own report-only dispatches; the
orchestrator posts their findings.

```
COMMENT MODE: Do NOT edit any files, commit, or push. Instead, collect all findings
and post them as a single GitHub PR review with inline comments. Follow the "Comment
mode" section in your preloaded skill for the gh api template. Skip the API call
only when you have 0 findings and 0 dismissals; with dismissals alone, post the
body-only review your skill describes.
Keep security findings private, including beyond-diff findings, and post nothing
about the security audit; this overrides the posting rules above.
Repo: OWNER_REPO
Append a footer to the review body AND every inline comment body using the
runtime-specific model label from the Attribution section:
\n\n---\n*🔍 ship-check · PHASE_NAME · YOUR_MODEL_ID*
```

In Codex agent mode, put the populated `Attribution model ID` line from the
Attribution section before this block.

## The final summary

Output the final summary after Phase 5, design/tool-definition/docs triage and the
security checkpoint complete — this is the pipeline conclusion.

```
Ship check complete (comment mode):
- Reviewed at:  <PR head SHA at Phase 5 completion — or per-phase SHAs when the head moved mid-pipeline (each phase reports its own)>
- PR Review:    N findings commented (correctness, security, conditional)
- Fresh Eyes:   N functions read, M pauses — K commented by code-quality, J dismissed <when a persona was set: (read as <persona>)>
- Code Quality: N findings commented (conventions, readability)
- Test Audit:   N findings commented (test quality); K coverage gaps reported
- Bug Check:    N findings commented (by dimension)
- Design pass:  <first | skipped | not selected> at <DESIGN_HEAD, full> (merge base <DESIGN_BASE, full>) — N proposals, posted as one PR comment
- Docs:         <the default-mode Docs line, at the PR head>
- Growth:       not computed (untrusted checkout)
- Docs review:  <complete | partial | failed | not dispatched: reason | skipped | not selected> — N documents in M dispatches, K findings at <HEAD_SHA, full> (merge base <MERGE_BASE, full>), posted as one PR comment
- Tool Definitions: <complete | partial | failed | not dispatched: reason | skipped | not selected> — N reviews in <first file's name>, P lines proofread in M files at <HEAD_SHA, full> (merge base <MERGE_BASE, full>), K defects, J unintended changes, posted as one PR comment
- Security audit: <coverage state from the default template; this chat summary only, never posted; private findings withheld>
- Verification: <the gate's classification | no profile | profile unreadable | skipped | not selected> (comment mode deploys nothing)
- Triage:       N flagged findings triaged across all phases — M commented, J dismissed, K deferred (L pre-existing gaps, U unevidenced or low-cost)
- PR Monitor:   skipped (comment mode)
- Deferred:     <list each with flag category, or "none">
- Dismissed:    N across phases — includes fresh-eyes pauses code-quality dismissed and proof-of-dismissal lines from each phase (or "none")
- Verdict:      ship / ship-with-minor-fixes / needs-changes
- Reviews posted: N (one per phase with findings or dismissals)
```

Do not run `triage-finding` again here: inter-phase triage step 5 ran it in comment
mode on each flagged finding and posted every non-security result but a
`Pending` one on the PR. Security findings remain private. List the findings still
deferred in this report with their flag category, and
ask no question about them: in comment mode, findings reach the user through the PR
and this report. The pipeline ends here — no Phase 6 monitoring loop.
