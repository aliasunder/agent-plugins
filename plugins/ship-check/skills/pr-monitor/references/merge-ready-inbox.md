# Merge-ready Inbox

In a report-only run, skip Inbox writes and their checkpoints. Keep the parent
skill's private security records in every mode. For an authorized run, use the
helper for standard readiness notices, including held verdicts. Each card's owning
session posts its own notice; a queue coordinator does not replace it.

## Withdraw before resuming work or reporting a blocker

1. Before the first local edit on a formerly merge-ready PR, or before reporting
   that its earlier verdict is now blocked, identify the standard notice for that
   verdict. Follow the hand-off or existing session log, including across dates,
   or check the Console Inbox and Timeline. Use the SHA the notice announced,
   which can differ from the local or GitHub head. Takeover sessions and sessions
   on the other machine can withdraw a notice for a PR the user authorized them
   to resume. A queue coordinator can withdraw one whose merge would do harm while its
   session is busy or has ended. Skip a notice already confirmed withdrawn.
   After possible submission, inspect or retry **only** the exact ID printed by
   that attempt. If the ID is lost, report uncertainty and skip the lookup. Never
   run the posting command to discover an ID.
2. Run the command below. If you already have the intended notice's canonical
   identity, add `--notice-id '<canonical notice identity>'` to target only that
   notice. Without an ID, the helper searches the retained Inbox for the unique
   active notice that matches the repository, PR and SHA. It prints
   `selected notice identity:` with canonical JSON before sending.

   ```sh
   peer merge-ready --withdraw --repo <owner/name> --pr <number> --sha <announced SHA>
   ```

   In Codex, run the helper outside its sandbox, as with `peer mailbox`.
3. If the initial lookup reports no match or several matches, confirm which notice
   belongs to the verdict you are withdrawing. Rerun with both its
   `--sha <announced SHA>` and `--notice-id '<canonical notice identity>'`.
4. A line starting with `withdrawn (`, `already-withdrawn (` or
   `withdrawal confirmed in the owner Inbox (` confirms withdrawal of the printed
   identity. If the configured owner, current native proof or supported route is
   unavailable, or the attempt remains uncertain, tell the user withdrawal is
   incomplete. Continue work already authorized on the PR. Run `checkpoint` when
   available and record the repository, PR, announced SHA, printed identity and result.

For a new, changed or lifted hold, withdraw the old notice by its canonical identity
before posting a replacement. If withdrawal is uncertain, retain the exact-ID recovery
above and do not post a competing row. After confirmed withdrawal, run Steps 2–5
and reach a fresh verdict before posting.

## Hold for a merge order

Put the verdict on hold when this pull request would break something for users or data if it merged
before another one, or when a test or a budget that it needs is still open.

- **Reason:** what comes first, and what breaks without it: `PR 981 first: without it, an older app can
  no longer sign in`.
- **Lifting it:** this session lifts the hold once that has happened, without words from the user.
  Update the branch when it conflicts, withdraw the held notice, reach a fresh verdict, and post without
  `--hold`.
- **Hearing of the other merge:** ask the session that owns that pull request to message this one.
- **NOT a reason to hold:**
  - Both change the same files, or conflict with each other. Post the plain verdict. When the other one
    merges first, take the base in, settle the conflict and reach a fresh verdict.
  - The pull request is built on another one's branch. Link both with `gh stack link` instead.
  - A step follows after the merge. Post the plain verdict and tell the user the step one time.

## Post after a fresh readiness verdict

Only runs authorized to post use this command.

**Post EVERY merge-ready or held verdict with the command below, never to chat alone,**
in a standalone run and in ship-check's Phase 6 alike: the Console's "To merge" list,
where the user finds the PRs to merge, shows only posted verdicts. On the verdict (in
Phase 6, once the pre-merge delta review covers the current head), run the user's local
helper if it exists and put its output line in the report:

```sh
peer merge-ready --repo <owner/name> --pr <number> --sha <head SHA>
```

- For a held verdict, add `--hold "<reason>"`; once the hold is lifted, post without it.
  The helper accepts a normalized, non-empty reason. Before the first held post, confirm the configured owner has
  loaded the parser revision that supports hold; source checkout alone is not
  adoption. If unconfirmed, report delivery blocked.
- The held text is `READY-FOR-REVIEW (merge on hold) — PR #<n> in <repo> at <sha>: <same evidence>, every review finding answered. Hold: <reason>`. It omits `Merging is yours.`
- In ship-check's Phase 6 only, add `--ship-check`: the notice then says the full
  review covers this commit.
- With only known-flaky or unrelated CI failures, add
  `--unrelated-failures "<check names>"`.
- Run it on every eligible readiness pass. The helper prints `already posted`
  only for an existing active notice for the repo, PR and SHA with the same hold. After an uncertain send, the next
  eligible pass checks the Inbox for the notice. Use the delivery outcomes below
  to report whether delivery settled.
- Codex runs it outside its sandbox.

Report the `posted (<id>)` or `already posted (<id>)` result and, when present,
record the canonical JSON from the separate `notice identity:` line. A read mark,
including an automatic mark after a GitHub refresh, still suppresses a duplicate.
If the helper prints `existing notice differs (<id>); withdraw it before posting
the new verdict`, it exits nonzero; this is not settled delivery. Record the notice
identity when available, withdraw that exact identity, and follow the fresh verdict
procedure above. Explicit withdrawal allows a new notice at the same SHA. Run Steps 2–5 and reach
a fresh readiness verdict before announcing again.

## Determine whether delivery settled

Step 5 ends monitoring once either readiness verdict's delivery has settled. The
user does not want repeated passes while a PR waits for her merge, and the
merge-ready prerequisites already require every bot run on the head to have
finished and every comment to be answered.

Delivery has settled when the helper exits 0 and prints a line
starting with `posted (` or `already posted (`, when no helper exists, or when the
run is report-only and posts nothing.
A nonzero exit, including `ownership not confirmed`, is undelivered even when
the first line says `already posted`. Report `post failed`, `inbox unreadable` or
`no Agent Console is configured` as undelivered and mark the snapshot blocked. Follow the
parent skill's monitoring and stop rules. If the run continues, retry on its next
eligible pass.
