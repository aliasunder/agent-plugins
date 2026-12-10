# Comment mode

How the code-quality pass posts its findings when the dispatch prompt says **COMMENT MODE**; `SKILL.md` names the mode and points here.

When the dispatch prompt says **COMMENT MODE**, do not edit files, commit, or push.
Instead, collect all findings and post them as a single GitHub PR review with inline
comments.

### Procedure

1. **Review normally** — check dimensions 1 to 7 (naming, structure, error
   handling, comments, simplicity, module conventions, docs & comment quality). The
   only difference is the output path. Dimension 8 runs only in a design pass,
   which never posts to the PR.
2. **Collect findings** as you go. Each finding needs: file path (relative to repo root),
   line number, category tag, and description with the suggested fix.
3. **Post a single PR review** with all findings as inline comments:

```bash
gh api "repos/OWNER_REPO/pulls/PR_NUMBER/reviews" \
  --method POST --input - <<'REVIEW'
{
  "event": "COMMENT",
  "body": "## Phase 3: Code Quality\n\nN findings across M files. Reviewed at <HEAD_SHA>.\n\nDismissed: <proof-of-dismissal one-liners — or \"none\">\n\n---\n*🔍 ship-check · code-quality · MODEL_ID*",
  "comments": [
    {
      "path": "src/file.ts",
      "line": 42,
      "body": "**[naming]** `searchText` not `needle`\n\n```suggestion\nconst searchText = ...;\n```\n\n---\n*🔍 ship-check · code-quality · MODEL_ID*"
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

4. **If 0 findings and no dismissals**, skip the API call — report "0 findings"
   to the orchestrator only. With 0 findings but cleared suspicions, post a
   body-only review carrying the dismissal list — that is the artifact that lets
   a PR reader tell a clean diff from an unexamined one.
5. **Footer on every comment.** Append `\n\n---\n*🔍 ship-check · code-quality · MODEL_ID*`
   to the review body AND each inline comment body.
6. **Format each inline comment body** as:
   - Bold category tag: `**[naming]**`, `**[structure]**`, etc.
   - One-line description of the issue
   - Suggested fix as a code snippet (use GitHub's `suggestion` fence when the fix is
     a direct replacement — this gives the PR author a one-click "Apply suggestion" button)
   - Footer (see above)
