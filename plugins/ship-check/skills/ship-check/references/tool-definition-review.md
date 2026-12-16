# Tool-definition review: the procedure

Read this when `SKILL.md`'s "Tool-definition review (conditional)" sends you here: in full
after its gates pass, and in full from the top before a re-review. The gates, the record rule
and the re-review's gate stay in that skill, and every section this file names is in that
skill unless it names this file. `${CLAUDE_SKILL_DIR}` below means the folder that holds this
`references/` folder.

## Contents

- [Main steps 3 to 9](#main-steps-3-to-9)
- [The re-review, steps 3 to 8](#the-re-review-steps-3-to-8)
- [By mode](#by-mode)
- [Verdict](#verdict)

## Main steps 3 to 9

The review splits by file:

- **The first file in the plan** (the one with the most changed tools; in
  vault-cortex, `default.json`) goes to `ship-check:tool-definition-reviewer`
  (report only) for the full review.
- **Every other tool-list file** gets no dispatch. You proofread the lines its
  configuration words differently (step 6), for typos and broken sentences only.
  A full review per configuration costs a dispatch each and finds little that the
  first file's review missed.

3. **Plan the dispatches.** Run the plan script yourself, never through the
   reviewer: the script writes files under `--out`, and the reviewer may run without
   write access. Make a fresh parent folder, then pass a child that does not exist
   yet, because the script refuses an `--out` folder that already exists:
   ```
   mktemp -d <scratchpad>/probe-tool-definitions-XXXX
   bun <script> --plan --repo <repository root> --from MERGE_BASE --to HEAD_SHA --out <parent>/plan
   ```
   - `<scratchpad>` is the session scratchpad; with none, use `/tmp`.
   - `<parent>` is the folder `mktemp` prints.
   - `<script>` is `tool-definition-review/scripts/surface-diff.ts` in the folder
     that holds this skill's folder: `${CLAUDE_SKILL_DIR}/../tool-definition-review/scripts/surface-diff.ts`
     in Claude Code. When the runtime left `${CLAUDE_SKILL_DIR}` unreplaced (you see
     that literal text above), use the skills folder this `SKILL.md` was read
     from, such as `~/.agents/skills/`.
     Resolve the path to an absolute one and write it unquoted, so a permission rule
     written for that path matches.
   - The step **fails** when the script exits non-zero (its reason is on standard
     error), Bun is missing, or the parent folder cannot be created.
4. **Read the plan.** The script prints JSON. The fields this step uses are
   `records`, `files` (each with `current`, `base`, `reviewOnly`, `coldDispatch`,
   `batches`, `alsoChangedOnBaseBranch`), `filesWithNoToolChange`, `broken`,
   `removed`, `removedTools`, `addedThenDropped`, `notToolLists`, and `proofread`.
   - `records`: the number of changed tool definitions across all files. A
     definition shared by several files counts once.
   - `reviewOnly`: the changed tools in this file that no earlier file in `files`
     holds with the same definition. The first file's dispatches review them;
     later files' tools reach you only through `proofread`.
   - `coldDispatch`: true when `reviewOnly` holds more than eight tools. Eight is
     the most tools one dispatch takes through the diff read, a limit the
     tool-definition-review skill sets; the cold read has no limit.
   - `batches`: `reviewOnly` split into runs of at most eight names.
   - `proofread`: for each file after the first in `files`, the description lines
     and schema sentences its tools add that no earlier file adds to the same
     tool, as `{ path, tools: [{ name, lines }] }`. A later file whose added text
     all repeats earlier text is left out. Step 6 uses it.
   - `records` is 0 → `not dispatched`, with one reason for each non-empty list:

     | Non-empty list | Reason |
     |---|---|
     | `filesWithNoToolChange` | no tool needs review: only instructions, prompts, tool order, key order, or formatting changed; a new file ships only definitions that a changed file with a base version already shipped; or, in a re-review, no tool text changed since the last review except edits from the base branch |
     | `removed` or `removedTools` | only tools were removed |
     | `addedThenDropped` | the branch added tools and dropped them again |
     | `broken` | a tool-list file no longer parses as one |
     | `notToolLists` | the changed JSON files are not tool lists (name the paths) |

   - A changed file that appears in none of these lists holds only tool changes
     that another file in `files` reviews (the plan reviews equal changes across
     files once), so it gets no dispatch of its own. In a re-review, a file the
     base branch deleted and this branch never touched is also in no list.
   - When every list is empty and `records` is 0, the reason is
     `the base branch deleted every changed tool list`.
   - Each `broken` or `removed` file goes to the user as a finding before the verdict.
   - List every `removedTools` and `addedThenDropped` entry in the summary. A removed
     tool whose name the PR title or body does not mention (in local mode, the
     range's commit messages, as step 5 reads them) goes to the user as a finding.
5. **Intended tools.** Collect every name in the plan's `reviewOnly` lists that
   appears as a whole word in the PR title or body
   (`gh pr view <number> -R OWNER_REPO --json title,body`, where OWNER_REPO is the
   repo identifier from "Orchestrator setup", resolved the same way in every mode);
   in local mode, in the subjects and bodies of the range's commit messages. A
   whole word means `vault_search` does not match inside `vault_search_by_tag`.
   None → `not stated`. Never pass the PR description itself.
   - This is ONE list for the whole step. Every dispatch gets the same
     `Intended tools:` line, even one whose `Review only:` names a single tool,
     because each report's Unintended text changes list covers every changed tool
     in its file (step 8).
     - Wrong: `Intended tools: vault_search` for a file whose only record is `vault_search`.
     - Right: the full list from this step, in every dispatch.
6. **Dispatch the first file; proofread the rest.** Only the FIRST entry in
   `files` goes to the reviewer. NEVER dispatch the reviewer for a later entry:
   the proofread at the end of this step covers it.

   The reviewer reads each tool twice: a cold read of the current definition
   alone, then a diff read against the base. A `Pass: cold` or `Pass: diff` line
   limits a dispatch to one of the two; without the line it does both. For the
   first entry in `files`:
   - `coldDispatch` false → one dispatch for the file's single batch, with no
     `Pass:` line.
   - `coldDispatch` true → one `Pass: cold` dispatch carrying only the current file
     and every name in `reviewOnly`, plus one `Pass: diff` dispatch per batch.
   - Include the `Repository root:` line, so the reviewer traces each edit's
     failures into the server's source.
   - Number the report files with one counter across the whole step:
     `report-1.md`, `report-2.md`, … in the parent folder. The `batch <n>` in each
     description counts within the file.
   - In local mode, change the prompt's `branch <branch>` and `PR #<number>` the way
     "Dispatch prompt changes" under Local review mode says.

   The parenthesized `(only when …)` note in this template is an instruction to
   you, not prompt text: keep the line, without the note, when its condition
   holds, and drop the whole line otherwise.

   ```
   Agent({
     subagent_type: "ship-check:tool-definition-reviewer",
     model: "<resolved model>",
     effort: "<resolved tool-definition effort>",
     description: "Tool definitions — <file name>, batch <n> — <resolved model> / <resolved tool-definition effort>",
     prompt: "Review the MCP tool definitions changed on branch <branch> (PR #<number>).\nCurrent surface: <current>\nBase surface: <base, or: none>\nIntended tools: <step 5's list, the same in every dispatch, or: not stated>\nRepository root: <repository root>\nReview only: <the batch's names>\nPass: diff   (only when coldDispatch is true)\nReport file: <parent>/report-<n>.md\nReturn the Defects list, the Unintended text changes list, and the Unfinished entries and Status lines."
   })
   ```

   The cold dispatch carries only these four review-input lines. Runtime dispatch
   controls, its model/effort label and Codex attribution still follow Execution:

   ```
   Agent({
     subagent_type: "ship-check:tool-definition-reviewer",
     model: "<resolved model>",
     effort: "<resolved tool-definition effort>",
     description: "Tool definitions — <file name>, cold read — <resolved model> / <resolved tool-definition effort>",
     prompt: "Current surface: <current>\nReview only: <every name in reviewOnly>\nPass: cold\nReport file: <parent>/report-<n>.md"
   })
   ```

   - Send every dispatch in one message. They write nothing but their reports, so
     they run in parallel.
   - **Codex:** spawn `agent_type: "ship-check:tool-definition-reviewer"` with the
     resolved model and reasoning_effort, with `fork_turns: "none"`, as required
     by Execution. Codex has no operation to close an agent, so a
     spawn refused with "agent thread limit reached" waits on `wait_agent` for one of
     this step's own dispatches, then retries. When none of this step's dispatches
     is running, the refusal fails the step.
   - **OpenCode:** the subagent is `ship-check--tool-definition-reviewer`.
   - The runtime has no reviewer agent → `not dispatched: no reviewer agent in this
     runtime`; the verdict rule below applies.
   - A dispatch that errors (an API error, a timeout) is retried once. A second
     error fails the step.
   - A reviewer that cannot write its report file returns the report inline, under
     a `Report file not written:` line. Save it to the named path yourself.

   **Proofread the later files yourself**, from the plan's `proofread` list. Each
   line there is text a later file adds that no earlier file adds to the same
   tool, so the reviewer never reads it. Read every line and flag ONLY:
   - a typo or misspelled word;
   - a grammar error: a missing, doubled, or wrong word;
   - a sentence the configuration left broken by dropping a clause, such as a
     dangling "or", an empty list, or a "see" with no target;
   - a tool name the file does not serve. The file's own tool names are the
     `inScope` list of `bun <script> --current <current> --names`, where
     `<current>` is the `files` entry with the same `path`.

   Do NOT judge facts, length, routing, or rubric dimensions in these lines; the
   first file's review covers the wording the files share.
   - Wrong: flagging "this line repeats the schema" in a `readonly.json` line.
   - Right: flagging `Prefer  to change part of a note.` where the
     configuration dropped the tool name.

   Write each finding as a Defect with the file path, the tool, the line, and the
   corrected text. An empty `proofread` list means there is nothing to proofread.
7. **Unfinished entries.** A report whose `Unfinished entries:` count is above 0
   names its unfinished tools on that line. For each such report, send ONE
   continuation dispatch: the same file and inputs as that report's dispatch,
   `Pass:` line included, with `Review only:` set to its unfinished names. A diff
   dispatch held at most eight names, so its continuation stays within the
   eight-tool limit (step 4).
   Names still unfinished after the continuation make the step `partial`; never
   send a second continuation.
8. **Triage the findings.** The reviewer reports without flag categories, so give
   each Defect one of inter-phase triage's five categories (its step 1) yourself,
   then run inter-phase triage on each report's Defects and on your proofread
   Defects:
   - A fix that edits only description text is not an interface change. A fix that
     edits an input schema (a type, `required`, `enum`, or a parameter name) is an
     interface change, so its finding goes to the user.
   - An unintended text change ALWAYS goes to the user, never to a fix. Only the
     author knows whether it was meant. Run inter-phase triage on it as a finding
     the user decides (inter-phase triage step 5).
   - Each finding step 4 sends to the user also goes through inter-phase triage as
     a finding the user decides: a broken or removed file, and a removed tool that
     the PR title or body (in local mode, the range's commit messages) does not
     mention.
   - Count unintended changes once per tool and change: entries in two reports are
     one change when they name the same tool and the same shared line or changed
     part. A report's Unintended text changes list covers every changed tool in its
     file, not only its `Review only:` names, so one change appears in every report
     on that file.
   - A tool listed in `alsoChangedOnBaseBranch` was changed on the base branch too:
     say so with any finding on it, since its diff can hold the base branch's edit.
   - Fixes follow the mode's rule in the table below. The re-review covers them.

Step 9 (continued): the `classes:` field, after the record rule in `SKILL.md`.

   In the same line, write `classes:`
   listing every text-class fix applied in this review's triage, as
   `<name> (<tool>): <test>`, the test being one sentence in the words of the check
   that found it. A text class is a fault that the tool definitions in the surface
   file alone can settle. "The re-review", step 6, sweeps these classes; each
   re-review keeps the field, adds the classes it sweeps and marks them swept
   (re-review step 7), so a later sweep reads each test and mark from it.

## The re-review, steps 3 to 8

Steps 1 and 2, the re-review's gate, are in `SKILL.md`; "main step N" is a step of this file's
main list for steps 3 to 9 and of `SKILL.md` for steps 1, 2 and 9's record rule.

3. Plan with `--since`, in a fresh parent folder:
   ```
   bun <script> --plan --repo <repository root> --from MERGE_BASE --to HEAD_SHA --since TOOL_REVIEW_SHA --since-from OLD_MERGE_BASE --out <new parent>/plan
   ```
4. Read the plan, collect the intended tools, dispatch the first file, proofread
   the rest, and send continuations as in main steps 4-7. A non-null `base` is a file the script composes from several
   commits: for each tool under review, the version its diff starts from, and the
   current version of every other tool. For example, when `vault_search` changed
   since the review, `vault_read_note` did not, and the base branch changed
   neither, the composed `base` holds `vault_search` as it was at TOOL_REVIEW_SHA
   and `vault_read_note` as it is at HEAD_SHA. Diffed against it, a file shows
   only this branch's edits since the review, so a dropped fact is one dropped
   since then. A `base` of null marks a file that was not a tool list at the
   review; its tools are reviewed with no base.
5. **Triage and hold.** Triage as in main step 8 ("Triage the findings"),
   except that every re-review finding goes to the user, with `triage-finding`'s
   Instructions input "the user decides this finding; fix now or dismiss; no card:
   a tool-text fix found while the PR is open lands in that PR". NEVER fix a re-review finding through triage: each round
   rereads whole tools and can raise new small defects, and fixing them would
   start the loop again. The user's earlier decisions stand for text that did not
   change. Collect the user's answers. A `Fix` result here is held as an instruction,
   not applied: this is the one exception to inter-phase triage step 5's "apply
   it as step 4 says". Nothing is edited on disk until re-review step 7, so no
   commit made before then can include the held fix.
6. **Sweep the classes.** Run this step when the user chose to fix at least one
   text-class defect this round (main step 9 defines a text class), such as an
   unexplained returned field or a dangling referent. Run it also when the
   `classes:` field holds an entry with no sweep mark, even in a round with no
   such fix. A class whose test needs the handler code stays with bug-check and
   you.
   - **Classes to sweep:** each text class this round's accepted defects name,
     plus each `classes:` entry with no sweep mark, read with its test from the
     latest `Tool Definitions:` summary line. Each class carries its one-sentence
     test. When a named check found the accepted instance (a Structure test, a
     caller-use shape), copy that check's words: a paraphrase can narrow the test
     and miss instances.
   - **The first file:** plan as main step 3 ("Plan the dispatches") does,
     without `--since`, in a fresh parent folder, and send `Pass: class` over
     the first file's `batches` (every tool the PR changes in that file, eight
     to a batch), all in one message. Each dispatch carries `Current surface:`,
     `Review only:` (one batch), `Pass: class`, `Classes:` (one line per class:
     its name, its test, its quoted accepted instance, and the fix the user accepted,
     or for a class read from the `classes:` field, the fix applied in that
     earlier triage) and `Report file:`. It carries no `Intended tools:`,
     `Base surface:` or `Repository root:` line.
   - **The other planned files:** check the same class tests yourself on each
     tool that has `proofread` lines (only the first file gets a reviewer). Read its whole definition with
     `bun <script> --current <that file's current> --show '<tool>'`, apply the
     test, and report only instances in its proofread lines.
   - **A class this round accepts again after an earlier sweep** is swept only
     over tools changed since then: plan with `--since <the SHA in its sweep
     mark> --since-from <the merge base in its mark>`. Classes with different
     scopes go in separate dispatch sets.
   - **A `partial` report:** re-dispatch its unfinished tools once, four per
     dispatch, half the eight a batch holds, since that batch did not finish.
     List tools still unfinished to the user with the class questions; the verdict
     waits until they are swept or the user accepts the gap.
   - **Ask:** drop sweep instances the user already decided this session (same tool,
     same sentence). Pass the rest to `triage-finding` as findings the user
     decides, one call per class listing its instances, so the user gets one question
     per class. Sweep findings NEVER start another sweep in this round.
7. **Commit and record.** From the second re-review (in local mode, from the
   first), ask the round question (the "From the second re-review, the user
   decides…" bullet, "Pre-merge delta review" step 6 in `SKILL.md`) after the sweep's answers. Then apply every accepted
   fix and commit once. Re-review step 8 records HEAD_SHA, the commit before
   these fixes, so the next re-review reads them; the round question's
   no-further-review answer records the fix commit instead. In the same
   `Tool Definitions:` summary line, write `re-review round <n>`, with n the
   round count that bullet keeps. In `classes:`, add each class this round swept
   that it does not list yet, with its test, and give each class this round
   swept the sweep mark `swept at <HEAD_SHA read> (merge base <MERGE_BASE>)`,
   replacing an earlier mark. The summary line is rewritten on each pass, so
   carry the earlier `classes:` entries forward.
8. Record the new tool-review commit as in main step 9 ("Record the tool-review
   commit").

- **A reorder-only edit may skip its dispatch, at your judgement.** At re-review step 4,
  before dispatching, read each `reviewOnly` tool's diff against the plan's
  `base` (`bun <script> --current <current> --base <base>`). Leave a tool out of
  the dispatch when every change to it only reorders text the last review
  already read, so each claim reads the same before and after the edit:
  - a clause or sentence moved, or sentences joined or split;
  - the words around a moved part changed only to fit the new sentence: a
    connective, a pronoun, or a verb's form.

  A changed word that carries a fact (a tool or parameter name, a number, a
  condition, a remedy, an error message) is not a reorder: dispatch that tool.
  - Wrong: dispatching the reviewer because "Properties are kept as written, and
    CRLF line breaks are saved as LF — properties must be edited via X" became
    "Properties are kept as written — edit them via X. CRLF line breaks are
    saved as LF."
  - Right: skipping that tool, and dispatching it when the same edit also adds
    "or Y" to the editors it names.

  When you skip a tool:
  1. Name it in the step's `Tool Definitions:` summary line:
     `not dispatched: reorder only (<tools>)` when you skip every tool, or
     `; reorder only, not dispatched: <tools>` after the outcome otherwise.
  2. Record the new tool-review commit as in re-review step 8, so the next
     re-review diffs from the reordered text.

## By mode

| Mode | When it runs | What happens to findings | Class sweep (re-review step 6) | Round question |
|---|---|---|---|---|
| Default | After Phase 5; re-review before each merge-ready verdict | First review: triage, fixes committed and pushed by "Push the fixes". Re-review: to the user | Runs in step 6 | From round 2 |
| `--comment` | After Phase 5; no re-review (Phase 6 is skipped) | One PR-level comment holding each report's Defects and Unintended text changes, posted under "Non-inline findings still land on the PR" with component `tool-definitions`; nothing edited | Not applicable: no re-review | Not applicable |
| `--report` | After Phase 5; re-review whenever a merge-ready verdict is checked or ship-check runs again in the session | To the user only; `--report` wins over every other mode's fixing rule | Never: nothing is fixed in the run | Never asked; the summary line still writes `re-review round <n>` |
| `--local`, `--diff` on a branch | On the range; then, when triage committed a tool-text fix, one re-review before the summary | First review: triage, fixes committed. Re-review: to the user | Runs in step 6 of each re-review, including repeated runs in one session | From round 1, because a local run makes its re-review before the summary: the same two options. "One more re-review" runs another before the summary; "no further re-review" records `accepted unreviewed` |
| `--local` on `main` or a detached head | On the range | To the user only, under the local-on-`main` rule | Never | Never |
| Standalone pr-monitor's tool-text re-review | Before a merge-ready verdict, when tool text changed since the last review (pr-monitor's "Tool text" item runs this section) | As in default | As in default (it runs this section) | As in default |
| `--inline`, `--fork` | Invoke the `tool-definition-review` skill in this context or a fork with the same inputs, file by file, at most eight tools per diff pass | As in default; the status can be `complete` and is labelled "not cold", because the cold read ran with this session's context instead of a stranger's | As in default | As in default |
| `--skip tool-definitions` | Never, and no re-review | Summary: `skipped` | Never | Never |
| `--only` including `tool-definitions` | After the other selected phases | As in default | As in default | As in default |
| `--only` without `tool-definitions` | Never | Summary: `not selected` | Never | Never |
| `--model`, `--effort` | Execution's resolved controls, including each continuation, re-review and class pass | — | — | — |

## Verdict

Withhold the merge-ready verdict (in comment and local modes, the `ship` verdict)
until the user accepts the missing coverage in words when the step:

- failed: the script exited non-zero, Bun is missing, the parent folder could not
  be created, a dispatch failed after its retry, or a spawn was refused while none
  of this step's dispatches was running;
- stayed `partial` after its continuation;
- left tools unswept in a class sweep ("The re-review", step 6) after their one
  re-dispatch, unless a later sweep covers them; or
- could not be dispatched because the runtime has no reviewer agent.

Deferred findings already hold the verdict, a `Pending` one included until it settles
(inter-phase triage step 5), as pr-monitor's Step 5 also lists pending findings as
blockers. Reporting says which of them to put to the user for a decision before any
verdict.
