# Verification: steps 3 to 7

Read this when `SKILL.md`'s "Verification (conditional)" step 2 reports `artifact change` or
`local change`. Steps 1 and 2 (the profile and the gate) stay in that skill, and every section
this file names is in that skill unless it names this file. `${CLAUDE_SKILL_DIR}` below means the
folder that holds this `references/` folder.

When the profile says `Kind: per-pr`, the project has no shared instance. Read the rules note's
"A profile of kind per-pr" section before step 3: it names the parts of steps 3 and 5 that do not
apply and what replaces them. NEVER reserve, wait for or read a live image for such a profile.

3. **Current?** Apply pr-monitor Step 5's verification check. Current →
   `current (<headRefOid>)`, done; otherwise `stale since <Head>` (the evidence's
   `Head:` SHA), or no evidence yet; both go on to step 4.
4. **Mode.** In `--report`, `--comment` and local modes, end here with the
   classification; deploy, ask and write nothing. Comment and local modes have no
   Phase 6, so they run steps 1 to 3 after the tool-definition review, before the
   summary; `--report` with a PR runs them at Phase 6's usual point. In any mode, a
   fork PR (`isCrossRepository`) → `needs the maintainer's live test`.
5. **Deploy and probe** (default mode). Post the stage plan, then:
   - a. Behind main: the gate script with `--from <headRefOid> --to origin/<base-branch>`; empty
     or exempt → continue; otherwise the note's "Behind main" section decides. That
     section merges `origin/<base-branch>` only on a conflict (`DIRTY`), a required up-to-date
     branch (`BEHIND`) or a base change the PR depends on; being behind alone is NOT a
     reason to merge or to deploy again, so with none of the three, continue at the
     current head. After a merge, the step re-enters once CI, the bots and the delta
     review have run on the new head, and the same section judges whether the new head
     needs another deploy or takes a judged `Reuse:` line, written to this session's
     log (never the PR body); when unsure, deploy.
   - b. Confirm local HEAD equals `headRefOid`. Take Phase 4's stand-in table; when
     artifact files changed since the head Phase 4 audited, dispatch
     `ship-check:test-auditor` with `Stand-in audit:`, the Phase 4 template's
     `Audit paths:` lines and `Range: <that head>..<headRefOid>`.
   - c. Reserve the instance per the note's reservation section (peers per the
     peer-messaging skill, the release hold, its waits).
   - d. Record the live image with the profile's `Confirm:` command and read the before
     values on it, in a probe subagent that returns outcome rows.
   - e. Snapshot `gh run list` for each `Workflows:` entry; nothing queued or running →
     run `Deploy:`, bind the new run and the image to `headRefOid` as the note's
     "Deploy and binding" section says.
   - f. Read the after values and probe each audit boundary in the probe subagent; then
     the note's post-probe re-read. Any other run or any change →
     `blocked (<what moved>)`, return rule, stop.
   - g. Write the evidence section the note describes, with a fresh body read, a
     splice under the profile's `Evidence:` heading and a re-read; no raw output,
     vault content or container inspect JSON in the body. The PR body is public,
     so its section carries only `Head: <full SHA>`, the
     `| Probe | Before | After |` table and the "On the instance" paragraph, and it
     ends there. Write the internal records to this session's log (the session log
     the checkpoint skill keeps; run that skill to create the log when the session
     has none), NEVER the PR body: the `Stand-in audit:` lines
     (Phase 4's table with each check rewritten as its outcome), any `Reuse:` line
     and any `Verification skipped at` line.
     - Wrong: a `Stand-in audit:` block or a `Reuse:` line in the PR body.
     - Right: the PR section ends at the "On the instance" paragraph, and the
       session log holds the stand-in audit and any reuse or skipped-retest line.
   - h. The return rule; then remove the release hold, which tells the subscribed
     sessions. Message a session that asked you directly, and post again in the
     vault-note channel when you posted the notice there. Post nothing to the
     user's Inbox.

   When the profile's `Confirm before:` lists a command (`deploy`, `force-deploy`,
   `body-write`), ask the user before running it. With no `Confirm before:` line,
   run every command without asking: a clear check (nothing queued, no peer hold,
   no foreign `:test` build) is the go-ahead, and the user is never a gate on a
   test deploy. A profile command marked *unverified* stops the step at that
   command and asks; never run it unasked.
6. **Local route** (`local change`): no deploy. Probe each `probe locally` row of the
   stand-in table in a subagent with throwaway local resources, write the PR's
   evidence section with `Image: none (local probes)`, and write each row's outcome
   in the note's words (`probed locally`, `read from source`) as the `Stand-in audit:`
   lines in this session's log, NEVER the PR body (5g's Wrong/Right pair applies).
   Record a boundary that cannot be probed as `unverified: <why>`, a deferred finding
   that holds the verdict.
7. **Report** the `Verification:` line (Reporting).
