# The final prose read

Read this when the ship-check skill's "The final prose read" says the read is due. The
"main" steps and "The re-review" are in that skill's "Docs review (conditional)" section.

1. **Dispatch one agent**, with the Final prose read class's model and effort
   (Execution). NEVER send it as `general-purpose`: that type has no effort of its own,
   so a lost `effort` field goes unnoticed. Use the agent type that sets the effort,
   such as `task-effort-high`. Name only the documents in which the PR adds or rewrites
   prose. The parenthesized `(only when …)` note is an instruction to you: keep the
   field without the note when its condition holds, and drop the whole field otherwise.

   ```
   Agent({
     subagent_type: "<the agent type that sets the resolved effort, such as task-effort-high>",
     model: "<resolved final-prose-read model>",
     effort: "<resolved effort>",
     description: "Final prose read — <resolved model> / <resolved effort>",
     prompt: "Read the finished document text of branch <branch> (PR #<number>) and advise on the prose. Report only: edit, commit, push and post nothing, and start no other agent.\nRepository root: <repository root>\nBase: <MERGE_BASE>\nHead: <HEAD_SHA>\nDocs guide: <vault path, read with vault_read_note | none>\nDocuments:\n<paths, one per line>\nTwo versions:\n<one line per long passage still listed: path, heading, the cut commit's full SHA, the sibling passages' median length in words>   (only when a long passage is still listed)\nFor each document, read `git diff <Base> <Head> -- <path>` and, with `git show <Head>:<path>`, the whole section each hunk sits in and the sections beside it. Do not read the rest of the document, the PR description or earlier reviews.\nFor each passage the PR added or rewrote, name the document's reader and the question the passage answers, then judge: would that reader look for it under this heading; does it say more than they need; could it be plainer or shorter; does it read like the passages beside it. Check a replacement against the code only where it changes a claim.\nFor each line under Two versions, read the passage at that commit and at Head, and write the shortest version that serves the reader, with what the reader would lose in anything shorter.\nReturn at most ten findings, most useful first. Each has the path and heading, the quoted passage, the full replacement text, and one sentence on why the reader is better served. The Two versions answers come on top of the ten. Say which passages need no change."
   })
   ```
2. **Findings** go where a re-review's do (The re-review, step 5). Apply
   the accepted ones in one commit, then run main step 8's post-fix check on it
   (`${CLAUDE_SKILL_DIR}/references/docs-review.md`, read in full before this step when a
   fresh `MERGE_BASE..HEAD_SHA` docs gate lists a document).
   The read does not change the recorded docs-review commit.
3. **A failed dispatch** is retried once on the run's model. It is advice, so a
   second failure is written in the summary line and never holds the verdict.
