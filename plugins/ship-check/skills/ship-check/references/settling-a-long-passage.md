# Settling a long passage

Read this when `passage-growth.ts` lists a passage. "Step 9" and "the final prose read"
are in the ship-check skill's "Docs review (conditional)" section.

Two cases are settled without the steps below:

- the user's own words about the passage's length, quoted with their date;
- text moved unchanged from another document, named with its path at the merge base.

Every other listed passage takes these steps, in this order. NEVER decide from the
long version alone: until the short one exists, every clause in front of you looks
needed.

1. **Read for the reader.** Read the docs guide's row for this document's reader, and
   the passages beside this one. Write down what the reader came to this passage to do.
2. **Commit the cut.** Rewrite the passage at its siblings' length. When a reviewer
   proposed a trim, start from its replacement. Run the script with `--to` on that
   commit: it must list neither the passage nor anything inside it.
3. **Put back only what the reader would lose.** For each clause the cut dropped, name
   what this reader could not do, or would get wrong, without it. Restore the clauses
   that have an answer, in a second commit.
   - A format is NEVER a loss. "It is a five-step procedure" and "these are four
     parallel points" describe the text, not the reader.
   - "Every clause is true" and "a reviewer asked for it" are not losses either.
   - A reviewer's `Cleared:` line is an opinion to weigh here. It settles nothing,
     because the reviewer has not seen the cut.
4. **Run the script on the result.** When it no longer lists the passage, stop here.
   Most passages end at this step.
5. **Still listed, and you would keep it: get an advisor's view, then decide.** Give the
   advisor both versions, the reader and the siblings' length, and NEVER which version
   you prefer. Ask for the shortest version that serves the reader.
   - Before the final prose read has run, that read is the advisor (its `Two versions:`
     field).
   - After it, dispatch one report-only agent for all the passages of the round, in the
     Ordinary review class.
   - When no advisor can run, take a version the script does not list.

Make both commits before the push, so reviewers and bots see one change. Record each
decision under `agent:` (step 9 in `${CLAUDE_SKILL_DIR}/references/docs-review.md`, read in
full before this step when a fresh `MERGE_BASE..HEAD_SHA` docs gate lists a document) and on
the `Docs:` line. A run that may not edit makes
no commit: it reports the cut as a recommendation and leaves the passage unsettled.

- Wrong: a setup section four times as long as the ones beside it is listed. You read it,
  find each sentence accurate, and write "stays: it walks the reader through five steps".
- Right: a backup section is listed. You commit a version at the siblings' length, and the
  only dropped clause with an answer is the one that says to stop the server first, since a
  copy taken while it runs can be unreadable. You put that clause back, and the script no
  longer lists the section.
