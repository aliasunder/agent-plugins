# Docs review: the re-review

The steps of the docs review's re-review, which "Docs review (conditional)" → "The re-review" in `SKILL.md` points here; the step numbers below are the ones that section, its By mode table and "The final prose read" refer to. From the step's last summary line, take the docs-review commit as DOCS_REVIEW_SHA and its merge base as OLD_MERGE_BASE.

1. Recompute MERGE_BASE and HEAD_SHA as in main step 1.
2. Run main step 2's gate over the branch's edits since the last review,
   `git -c core.quotepath=off diff --name-status --no-renames DOCS_REVIEW_SHA HEAD_SHA -- …`
   with the same pathspec. When MERGE_BASE differs from OLD_MERGE_BASE, run it
   again over `OLD_MERGE_BASE MERGE_BASE` and keep only the paths the PR's own
   gate (`MERGE_BASE HEAD_SHA`) also lists: a document the base branch moved
   under this PR's edits is reviewed again, one only the base branch changed is
   not the PR's. The gate passes when either lists a document.
3. **Skip a typo-only change.** Read `git diff DOCS_REVIEW_SHA HEAD_SHA -- <each
   listed path>`. When every hunk only fixes a typo, or rewraps lines so that
   every line stays within the document's wrap width (the column its wrapped
   prose lines stop at), write
   `not dispatched: typo only (<paths>)` in the summary line, record HEAD_SHA as
   the new docs-review commit, and stop. A reorder dispatches: in a document,
   order is emphasis, so the tool text rule that exempts reorders does not
   apply here. A changed word that carries a fact (a name, a number, a condition,
   a command) dispatches too.
4. Before this step, read `${CLAUDE_SKILL_DIR}/references/docs-review.md` in full when a
   fresh `MERGE_BASE..HEAD_SHA` docs gate lists a document. Dispatch as in main steps 3 to 6
   (step 3 in `SKILL.md`, steps 4 to 6 in that file), with `Since: DOCS_REVIEW_SHA` and the
   `Decided:` line built from the records in the session log the last
   summary line's `decided:` field names, only the ones that hold the user's words
   (main step 9). Dispatch only the documents this
   re-review's gate lists; with more than one batch, `All documents:` names
   that same list.
5. **Every re-review finding goes to the user**, with `triage-finding`'s
   Instructions input "the user decides this finding; fix now or dismiss; no
   card: a document fix found while the PR is open lands in that PR". NEVER fix
   a re-review finding through triage: each round rereads whole documents and
   can raise new small findings, and fixing them would start the loop again. A
   `Fix` result is held as an instruction, not applied. The user's earlier
   decisions stand for text that did not change. A trim, cut or merge of a listed
   passage is yours to decide ("Settling a long passage"), and in a delegated run
   every finding is (inter-phase triage step 5).
6. **Commit and record.** When By mode's Round question column says so, ask
   the round question after the user's answers to this round's findings: the
   "From the second re-review, the user decides whether the round's fixes get
   another review" bullet in "Tool-definition review (conditional)" → The
   re-review, read with "docs-review commit" for "tool-review commit" and
   `accepted unreviewed: <documents> at <SHA>` in this step's summary line.
   Then apply every accepted fix and commit once, beside the two commits a long
   passage takes, and run main step 8's post-fix check on the result. For that
   bullet's parent test, the fix commit may be the last of several when every commit
   since the round's `HEAD_SHA` holds only this round's docs fixes.
   - Record HEAD_SHA (the head the reviewer read, before these fixes, so the
     next re-review reads them) as the docs-review commit. The round question's
     no-further-review answer records the fix commit instead, as that bullet
     says.
   - Add this round's decisions to `decided:`, and write `re-review round <n>`.
- No recorded docs-review commit, or one git cannot find → run the step in
  full and say so in the summary.
- In "Pre-merge delta review" step 2, a delta that changes a document a person
  reads is never trivial by itself; this re-review's step 3 decides.
