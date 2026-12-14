# Merge-ready Inbox

In a report-only run, leave the Inbox and session records alone. For an authorized
run, use the helper only for standard merge-ready notices. A lane lead's READY
notice follows its own workflow.

## Withdraw before resuming work or reporting a blocker

1. Before the first local edit on a formerly merge-ready PR, or before reporting
   that its earlier verdict is now blocked, identify the standard notice for that
   verdict. Follow the hand-off or existing session log, including across dates,
   or check the Console Inbox and Timeline. Use the SHA the notice announced,
   which can differ from the local or GitHub head. Takeover sessions and sessions
   on the other machine can withdraw a notice for a PR the user authorized them
   to resume. Skip a notice already confirmed withdrawn.
   After possible submission, inspect or retry **only** the exact ID printed by
   that attempt. If the ID is lost, report uncertainty and skip the lookup. Never
   run the posting command to discover an ID.
2. Run the command below. If you already have the intended notice's canonical
   identity, add `--notice-id '<canonical notice identity>'` to target only that
   notice. Without an ID, the helper searches the retained Inbox for the unique
   active notice that matches the repository, PR and SHA. It prints
   `selected notice identity:` with canonical JSON before sending.

   ```sh
   bun ~/.agents/scripts/peer-messaging/notify-merge-ready.ts --withdraw --repo <owner/name> --pr <number> --sha <announced SHA>
   ```

   In Codex, run the helper outside its sandbox, as with `peer.ts mailbox`.
3. If the helper reports another announced SHA or multiple identities, confirm
   which notice belongs to the verdict you are withdrawing before selecting it
   with `--notice-id`.
4. A line starting with `withdrawn (`, `already-withdrawn (` or
   `withdrawal confirmed in the owner Inbox (` confirms withdrawal of the printed
   identity. If the configured owner, current native proof or supported route is
   unavailable, or the attempt remains uncertain, tell the user withdrawal is
   incomplete. Continue work already authorized on the PR. Run `checkpoint` when
   available and record the repository, PR, announced SHA, printed identity and result.

## Post after a fresh merge-ready verdict

**Post EVERY merge-ready verdict to the user's inbox, never to chat alone,** in a
standalone run and in ship-check's Phase 6 alike: the user finds the PRs to merge
there. On the verdict (in Phase 6, once the pre-merge delta review covers the current
head), run the user's local helper if it exists and put its output line in the report:

```sh
bun ~/.agents/scripts/peer-messaging/notify-merge-ready.ts --repo <owner/name> --pr <number> --sha <head SHA>
```

- A lane worker adds `--lead <address>` with the lead's address from its kickoff;
  the helper posts nothing while that lead is live, because the lead posts READY.
- In ship-check's Phase 6 only, add `--ship-check`: the notice then says the full
  review covers this commit.
- With only known-flaky or unrelated CI failures, add
  `--unrelated-failures "<check names>"`.
- Run it on every merge-ready pass: it posts once per commit and prints
  `already posted` afterwards, and a pass after an uncertain send settles it.
- Codex runs it outside its sandbox, as it does `cmux`.

Report the `posted (<id>)` or `already posted (<id>)` result and, when present,
record the canonical JSON from the separate `notice identity:` line. A read mark,
including an automatic mark after a GitHub refresh, still suppresses a duplicate.
Explicit withdrawal allows a new notice at the same SHA. Run Steps 2–5 and reach
a fresh merge-ready verdict before announcing again.
