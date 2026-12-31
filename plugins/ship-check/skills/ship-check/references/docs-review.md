# Docs review: the procedure

Read this when `SKILL.md`'s "Docs review (conditional)" sends you here: in full after its gate
lists a document, and in full before a re-review, the final prose read or the settling of a long
passage on a pull request whose docs gate lists a document. Steps 1 to 3, the pointers to the
re-review, the final prose read and the settling file, and the Verdict stay in that skill, and
every section this file names is in that skill unless it names this file. `${CLAUDE_SKILL_DIR}`
below means the folder that holds this `references/` folder.

## Contents

- [Main steps 4 to 9](#main-steps-4-to-9)
- [By mode](#by-mode)

## Main steps 4 to 9

4. **Batch and dispatch.** Split the gate's list into dispatches of at most eight
   documents and at most 150 KB of head text (`git show HEAD_SHA:<path> | wc -c`,
   whole sizes; 0 for a document deleted at head), grouped by the guide's doc
   map (a sibling set such as the deploy guides stays together; with no guide,
   by folder). The two caps bind and the grouping yields to them: a group
   larger than a cap is split at document boundaries, and a document larger
   than the byte cap alone is its own dispatch. The caps keep one reviewer's
   reading, the documents plus the code it opens to check them, inside its
   context; the grouping keeps the documents one reader compares in one read.
   A document is never split across dispatches; the reviewer reads every document
   whole. Send every dispatch in one message, with the tool-definition
   dispatches when that step dispatches too; the reviewers write nothing but
   their reports, so they run in parallel. Number the report files with one
   counter across the step: `docs-review-1.md`, `docs-review-2.md`, … in a fresh
   parent folder (`mktemp -d <scratchpad>/probe-docs-review-XXXX`; with no
   scratchpad, `/tmp`). Use the Ordinary review class (Execution). In local
   mode, change `branch <branch>` and `PR #<number>` the way "Dispatch prompt
   changes" under Local review mode says. The parenthesized `(only when …)`
   notes are instructions to you: keep the field, without the note, when its
   condition holds, and drop the whole field, its label line included,
   otherwise.

   ```
   Agent({
     subagent_type: "ship-check:docs-reviewer",
     model: "<resolved model>",
     effort: "<resolved docs-review effort>",
     description: "Docs review — batch <n> — <resolved model> / <resolved effort>",
     prompt: "Review the documents changed on branch <branch> (PR #<number>) as their readers.\nBase: <MERGE_BASE>\nHead: <HEAD_SHA>\nRepository root: <repository root>\nDocs guide: <vault path | none>\nDocuments:\n<this batch's paths, one per line, each with its status>\nAll documents:\n<every path the gate listed, one per line>   (only when the step has more than one batch)\nCandidates:\n<the held proposals on these documents, from the design pass's first pass, Phases 1, 3, 4 and 5 and delta reviews, one per line, with the sentences each names>   (only when one of them held a proposal on these documents, see "Design pass", step 5)\nCuts: <one line per piece the user cut this session: file, what was removed, the reason>   (only when the cut list is not empty)\nDecided: <one line per record that holds the user's words (step 9): document, section, quoted sentence, decision, user's words (<date>): "…">   (only in a re-review)\nLong passages:\n<the script's entries for these documents, one per line>   (only when it listed any)\nSince: <DOCS_REVIEW_SHA>   (only in a re-review)\nReport file: <parent>/docs-review-<n>.md\nReport only: edit, commit, push and post nothing. Return the Findings list and the Unfinished documents and Status lines."
   })
   ```

   - **Codex:** spawn `agent_type: "ship-check:docs-reviewer"` with the resolved
     model and reasoning_effort, with `fork_turns: "none"`, as Execution requires;
     a spawn refused with "agent thread limit reached" waits on `wait_agent` for
     one of this step's own dispatches, then retries. When none of this step's
     dispatches is running, the refusal fails the step.
   - **OpenCode:** the subagent is `ship-check--docs-reviewer`; it returns its
     report inline.
   - The runtime has no reviewer agent → `not dispatched: no reviewer agent in
     this runtime`; the verdict rule below applies.
   - A dispatch that errors (an API error, a timeout) is retried once. A second
     error fails the step.
   - A reviewer that cannot write its report file returns the report inline,
     under a `Report file not written:` line. Save it to the named path yourself.
5. **Check that the reviewer edited nothing**, as "Verify the tree stays clean"
   says for every report-only dispatch: right after the dispatches return,
   `git status --porcelain` prints nothing and `git rev-parse HEAD` equals
   HEAD_SHA; when either fails, stop and dispose of the edits as that section
   says, since a dirty tree can be a concurrent session's work.
6. **Unfinished documents.** A report whose `Unfinished documents:` count is
   above 0 names them on that line. For each such report, send ONE continuation
   dispatch: the same inputs with `Documents:` cut to its unfinished names.
   Documents still unfinished after the continuation make the step `partial`;
   never send a second continuation.
7. **Triage the findings.** The reviewer reports in its own classes; map each
   class to inter-phase triage's categories, then run inter-phase triage on
   every report's Findings. When the step ran in several dispatches, triage
   every report's `second home`, `wrong reader`, `wrong section` and `trim` findings together
   before applying any, so a move in one batch and a trim of its destination in
   another cannot leave a fact homeless or two pointers circular. Commit every
   docs fix of this step with the trailer `Ship-Check: docs-review · <model-id>`
   (Attribution): the reviewer attributes a removal to the pipeline when the
   removing commit carries a `Ship-Check:` trailer.

   | Finding class | Category | Rule |
   |---|---|---|
   | `contradicts code`, `contradicts another document` | A defect | `Fix` when small: at the fact's home and in every copy |
   | `dropped fact`, removed by the pipeline | A defect | `Fix`: restore it at its home |
   | `dropped fact`, removed by the author | The user decides | Only the author knows whether it was meant, as an unintended tool-text change (`references/tool-definition-review.md`, step 8) |
   | `lost lead or emphasis`, `orphaned section` | The user decides | Restoring a cut or a lead is a design choice on the document |
   | `order`, `second home`, `wrong reader`, `wrong section`, `format`, `generated copy stale` | `complex fix` | The matrix's rows apply; a `wrong reader` move lands in the destination document with a pointer left behind |
   | `trim`, `cut`, `merge` of a passage `passage-growth.ts` lists | You decide | "Settling a long passage", with the reviewer's replacement as the start of your cut |
   | Any other `trim`, `cut`, `merge` | The user decides, unless the project's `## Docs guide` section carries `- Trims: apply` | With that opt-in, triage may apply a `confident` one whose every dropped clause has a home, except a clause of a deliberate-copy class (the guide's list), which always goes to the user. NEVER applied by triage when `Docs guide:` is `none` |
   | Any class marked `untouched text` (a fault in a section no hunk touches; a fault anywhere in a touched section carries no marker and takes its class's row, and a passage this change's code made stale is `contradicts code`, not this) | `pre-existing gap` | Never an edit in this change; `triage-finding` can propose a card |

   The session that runs a real review which proposed a trim, cut or merge records the
   PR and its outcomes (proposed, approved by the user, decided by the agent, applied,
   kept after merge) on the project's task-board card that counts those outcomes, when
   the board keeps one.

   Pass each "the user decides" row to `triage-finding` with the instruction
   "the user decides this finding" (the docs entry among inter-phase triage step
   5's six kinds). A finding on approved copy, a `Cuts:` piece or a
   `Decided:` entry never reaches triage: the reviewer clears it, and when a
   reviewer still reports one, check its quoted sentence against the record and
   drop the finding when the record covers it. The record is the guide's
   approved-copy section (read it at the `Docs guide:` path) and the user's
   decisions this session, nothing else: a plan note's check, a task note, a
   commit message or a session log says what an edit intended, not that the
   user approved the copy, so triage never leaves a finding on that ground. A
   docs finding is a defect in the text, a decision for the user or a sentence
   that stays, never "new handling": the matrix's `Unevidenced or low-cost` row
   does not apply to it. Before a `contradicts code` or `contradicts another
   document` finding takes its `Fix` row, check its `Misleads:` line against the
   test in "Copy and claims": the document's reader, the case they meet and what
   they would do differently. When one of the three has no answer, leave the
   sentence and log the finding with the missing one.
   - Wrong: `Fix` on a security policy's "Every path a client sends is resolved
     then prefix-checked", because one kind of name is refused for its separators
     instead. The reporter reads that path traversal is blocked, and it is.
   - Right: `Fix` on a settings row that says a rejected token opens the sign-in
     page, when the container stops instead. The self-hoster waits for a page that
     never opens.
8. **The post-fix check.** After every commit that applies docs findings (step
   7's fixes here; each re-review round's held fixes; an `accepted unreviewed`
   round's fixes) and before its push, for each document the commit edited, run
   `git diff <the head the reviewer read> HEAD -- <path>` and read every removed
   clause. Each one must have the home its finding named, at the new head: open
   that document and section, or the code comment when the clause is how the code
   works, and quote the line. A clause with no home is
   restored at its home, in one more commit, before the push, unless its removal
   is on the session's cut list or among the decided findings (a deletion the user
   approved is never restored), its finding recorded that no reader asks for
   the fact, or it belongs to a long passage and step 3 of "Settling a long passage"
   found no loss for it. This check needs no dispatch.
9. **Record the docs-review commit.** Write HEAD_SHA (the head the reviewer
   read, before step 7's fixes) and MERGE_BASE into the step's `Docs review:`
   summary line (see Reporting) on every outcome: not dispatched, complete, or
   partial or failed once the user accepted the missing coverage. A partial or
   failed step the user has not accepted keeps the previous docs-review commit,
   so its documents are reviewed again next time. Write every finding decided
   this round (document, section, quoted sentence, decision) into the
   session log through the `checkpoint` skill (outside this plugin; it writes
   the session's log; without it, write them into the session's own notes file
   and name that file instead) at the time of the decision, and put the count and the
   log's path in the same line as `decided: <N> in <path>`, so a later pass in
   this session or another reads the decisions from the log that field names
   and never from memory.
   - **A decision the user made** ends with `user's words (<date>): "…"`, copied from
     the user's message; for an answer picked from a question, the option's label.
     Only these records become `Decided:` entries.
   - **A decision you made,** in a delegated run or on a long passage, ends with
     `agent: <the deciding evidence>`. NEVER send it to a reviewer: the next review
     has to judge the text without your opinion. When it raises the same finding,
     answer from this record. A finding you left unfixed is also an entry on the list in
     `references/left-out-findings.md`; a passage settled as "Settling a long passage" says
     is not.
   - Wrong, as a `Decided:` entry: "`Setup`: stays at this length, it is a five-step
     procedure", written by the agent. The reviewer clears the passage unread.
   - Right: the same decision in the log under `agent:`, and no `Decided:` entry.

## By mode

| Mode | When it runs | What happens to findings | Round question |
|---|---|---|---|
| Default | After Phase 5; re-review before each merge-ready verdict | First review: step 7's triage, fixes committed and pushed by "Push the fixes" after step 8. Re-review: to the user | From round 2 |
| `--comment` | After Phase 5; no re-review (Phase 6 is skipped) | One PR-level comment holding each report's Findings, posted under "Non-inline findings still land on the PR" with component `docs-review`; nothing edited | Not applicable |
| `--report` | After Phase 5; re-review whenever a merge-ready verdict is checked or ship-check runs again in the session | To the user only; `--report` wins over every other mode's fixing rule | Never asked; the summary line still writes `re-review round <n>` |
| `--local`, `--diff` on a branch | On the range; then, when triage committed a document fix, one re-review before the summary | First review: triage, fixes committed. Re-review: to the user | From round 1 |
| `--local` on `main` or a detached head | On the range | To the user only, under the local-on-`main` rule | Never |
| Standalone pr-monitor's docs review | Before a merge-ready verdict (pr-monitor's "Docs text" item runs this section): a first review when no docs-review commit is recorded, else a re-review when a document changed since that commit | As in default | As in default |
| `--inline`, `--fork` | Invoke the `docs-review` skill in this context or a fork with the same inputs, batch by batch | As in default; labelled "not cold" | As in default |
| `--skip docs-review` | Never, and no re-review | Summary: `skipped` | Never |
| `--only` including `docs-review` | After the other selected phases | As in default | As in default |
| `--only` without `docs-review` | Never | Summary: `not selected` | Never |
| `--model`, `--effort` | Execution's resolved controls, including each continuation and re-review | — | — |
