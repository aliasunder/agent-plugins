# Comment mode

The `--comment` run of ship-check, which "Comment mode" in `SKILL.md` points here.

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
