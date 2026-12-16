# Comment mode

Read this when the dispatch prompt says **COMMENT MODE**, as `SKILL.md`'s "Comment mode" says. It holds the posting procedure and the order a run resolves its `MODEL_ID` from; every section it names is in that skill.

When the dispatch prompt says **COMMENT MODE**, do not edit files, commit, or push.
Instead, collect all findings and post them as a single GitHub PR review with inline
comments.

## Procedure

1. **Hunt normally** — read every changed file in full, apply all 7 dimensions, use
   sequential thinking for disposition decisions (short notes: the facts you checked
   and your decision, one line each; never paste your reasoning into it). The only
   difference is the output path.
2. **Collect findings** as you go. Each finding needs: file path (relative to repo root),
   line number, dimension tag, confidence level, and description.
3. **Still categorize on two axes** — confidence × complexity. In comment mode, a
   finding default mode would fix or propose (Procedure, step 3) is labeled
   `would fix`, and flagged findings keep their category.
4. **Post a single PR review** with all findings as inline comments:

```bash
gh api "repos/OWNER_REPO/pulls/PR_NUMBER/reviews" \
  --method POST --input - <<'REVIEW'
{
  "event": "COMMENT",
  "body": "## Phase 5: Bug Check\n\nN bugs found across M files. Reviewed at <HEAD_SHA>.\nConfidence: A high, B medium, C low\n\nDismissed: <proof-of-dismissal one-liners — or \"none\">\n\n---\n*🔍 ship-check · bug-check · MODEL_ID*",
  "comments": [
    {
      "path": "src/file.ts",
      "line": 612,
      "body": "**[D1]** Description refs `vault_find_orphans`, should be `vault_get_outgoing_links`\n\nThe description says \"find notes with broken links\" but `vault_find_orphans` finds notes with no *incoming* links. Broken links are *outgoing* links, so `vault_get_outgoing_links` is the correct tool.\n\n*Would fix (high confidence)*\n\n---\n*🔍 ship-check · bug-check · MODEL_ID*"
    }
  ]
}
REVIEW
```

Replace `OWNER_REPO` with the dispatch prompt's `Repo:` value and `PR_NUMBER`
with the number in its `PR #<number>`. With no dispatch prompt, take them from
`gh repo view --json nameWithOwner -q .nameWithOwner` and
`gh pr view --json number -q .number`. Replace `MODEL_ID` with the exact
runtime model, from the first of these sources that applies:

- `Attribution model ID: <exact-id>` from the dispatch prompt, verbatim.
  Placeholder text is not an ID; treat it as a missing line.
- Without that line, a Claude agent may use the model ID from its system
  context without context-window or dated-build suffixes, and an OpenCode
  agent may use its runtime-exposed provider/model ID.
- When the skill runs inline in the user's own session rather than as a
  dispatched agent, use that session's exact model, resolved the way
  ship-check's Attribution section describes for inline mode.

A Codex child without the dispatch line stops before committing or posting and reports
an attribution blocker. Never infer a model from memory, parent prose, whichever Codex
session file (rollout) is newest, cwd, or display name.

5. **If 0 findings and no dismissals**, skip the API call — report "0 findings"
   to the orchestrator only. With 0 findings but cleared suspicions, post a
   body-only review carrying the dismissal list — that is the artifact that lets
   a PR reader tell a clean diff from an unexamined one.
6. **Footer on every comment.** Append `\n\n---\n*🔍 ship-check · bug-check · MODEL_ID*`
   to the review body AND each inline comment body.
7. **Format each inline comment body** as:
   - Bold dimension tag: `**[D1]**`, `**[D3]**`, etc.
   - One-line description of the bug
   - Evidence: quote the description sentence, trace the code path, explain the mismatch
   - Suggested fix (code snippet when possible)
   - Disposition: `Would fix (<confidence>)` or `Flagged: <category>`
   - Footer (see above)
