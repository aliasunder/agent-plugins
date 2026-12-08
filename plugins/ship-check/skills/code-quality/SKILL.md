---
name: code-quality
description: >
  Readability and convention compliance pass on production code, grounded in the
  project's AGENTS.md and the user's vault memory preferences. Use when asked to
  "do a readability pass", "code quality pass", "make more readable", "review code
  quality", "clean up against conventions", "simplify with my preferences", or
  "review against AGENTS.md". Different from the built-in /simplify (which is generic)
  — this loads project-specific conventions and personal preferences. A dispatch
  that says "Design pass: dimension 8 only" instead runs a report-only design pass
  over the whole change.
  NOT for: test file audits (use test-audit), full PR review (use pr-review), or
  generic simplification without convention grounding (use /simplify).
skills:
  - fable-mode
allowed-tools:
  - mcp__sequential-thinking__sequentialthinking
---

# Code Quality Pass

Readability and convention compliance sweep grounded in the project's own rules and the
user's codified preferences — not generic best practices.

## Review mindset

Approach this review as a skeptical outsider seeing the code for the first time:

- **Readability is this pass's responsibility; the dimensions are its instruments.**
  The outcome this review is accountable for is code a newcomer can read without
  pausing — naming, structure, comments, simplicity, and convention checks all exist
  to serve that outcome, not the other way around. A change that hurts readability
  is in scope even when no trigger or convention names it, and a
  convention-conformant line that still stops a reader is a finding, not a defense.
- **Don't trust existing code.** Code that "is already there" or "was just written"
  is not assumed correct. Every line is under review — not just new additions.
- **Default to thorough.** Review every item individually. No shortcuts, no skimming,
  no "looks fine." If you'd need to pause to verify something, verify it.
- **Report everything.** Flag every finding, even marginal ones. Mark uncertain findings
  with "Uncertain:" so the user can decide. Missing a genuine issue is worse than
  flagging a borderline one. **Exception: a design pass.** When the dispatch says
  `Design pass: dimension 8 only`, the pragmatic bar in dimension 8 (Whole-change
  design, below) replaces this rule: report only proposals that meet the bar, and
  report `Dimension 8: nothing found` for a clean change.
- **A trigger is dismissed only on its own boundary.** Every trigger below is a rule
  with an action, a condition, and a boundary that names when it does not apply;
  the boundary is the only valid reason to drop a match. "The function is small",
  "the input is validated upstream", "it matches the local style",
  and "no real readability gain" are not boundaries — they are the reasons the manual
  version was written in the first place, and they are exactly what the trigger exists
  to override. If the dismissal you are drafting does not quote the trigger's boundary,
  the finding stands. The one other valid reason is a project rule that every
  available fix would break, such as a comment that could only restate the code
  (step 3 of "How to report and fix"). (Observed: manual `lastIndexOf`/`slice` on a
  file path was dismissed as "clear, validated upstream"; it carried an off-by-one
  that `path.parse()` had no room for, and was replaced by it on the next read.)
- **Follow fable-mode discipline.** Write a stage map (numbered stages, each
  with its expected output) before starting. Verify each stage with a check that
  can fail. Self-critique before delivering findings.

## Before starting

Load these sources fresh — do not rely on what is already in context:

1. **Project conventions**: Read `AGENTS.md` (or `CLAUDE.md`) from the project root.
   Focus on the code style section — naming, immutability, early returns, comment
   philosophy, module layering, export style.

2. **Style core**: `vault_read_note({ path: "Reference/style-core.md" })` — the
   cross-audience invariants (every referent resolves, subject-verb-object
   sentences, no stacked compression, mechanism over adjective, no verbless
   fragments, format follows content shape, among others). They apply to doc
   comments, tool descriptions, and any prose in changed code — and they bind the prose this pass writes, so
   every comment added under dimension 4 and every doc rewrite under dimension 7
   must comply. Committed code comments' own rules live in
   `Reference/code-standards-typescript` → Comments, loaded in the next step.

3. **Code standards + preference recall**: Discover the standards notes first — the
   set grows and hardcoded lists go stale:
   `vault_search({ query: "code standards", filters: { tags: ["code-standards"], type: "reference", properties: { lifecycle: "living" } } })`
   Then `vault_read_note` the pass-relevant results — currently typescript,
   logging-observability, and the docs standards note
   (`Reference/code-standards-docs`, which grounds dimensions 4 and 7; doc
   comments are always in scope, so read it even when no markdown file changed) —
   plus any newer note matching the repo's language/stack.
   Then recall the dated memory entries for the change's domain, which hold
   preferences newer than the notes: `vault_memory_recall({ query: "<change domain>" })`

4. **The project's docs guide**, when the dispatch carries a `Docs guide:` line
   with a path: `vault_read_note({ path: "<the vault path>" })`. It names each
   document's readers, what each document carries, the rules that follow and the
   approved copy on record. Read it before dimension 7 and before judging a
   fresh-eyes pause on a markdown document: a term the guide keeps is never
   glossed, approved copy is never reworded, and a passage is judged by the
   reader the guide maps to its document. You edit no document either way: every
   claim, format, order, trim, cut or merge fix goes in the `Prose proposals` list
   ("Prose findings" below).

## Scope

- **Default**: sweep all files changed in the range the dispatch names:
  - `Base: <REVIEW_BASE>` → `git diff --name-only <REVIEW_BASE>...HEAD`
  - `Range: <reviewed-sha>..<head-sha>` (a pre-merge delta review) →
    `git diff --name-only <reviewed-sha>..<head-sha>`
  - Neither line → `git fetch origin <base-branch>`, then
    `git diff --name-only origin/<base-branch>...HEAD`, with `<base-branch>` the
    PR's base branch (`gh pr view --json baseRefName --jq .baseRefName`), or the
    default branch, usually `main`, when there is no PR. On the default branch
    itself, the diff is empty once that branch's commits are pushed: ask the user
    for a base instead of reporting 0 files.

  NEVER diff against local `main`: it can sit behind `origin/main` or hold this
  branch's commits, and then you review the wrong files.
- **If the user specifies files or a scope**: use that instead.
- **Design pass**: a dispatch that says `Design pass: dimension 8 only` runs
  dimension 8 alone, on the whole range its `Base:` line names (the "Neither line"
  range above when it has none), and follows dimension 8's read procedure instead
  of the per-file sweep below. Every other dispatch (ship-check's Phase 3, delta
  reviews, standalone passes) skips dimension 8.
- **Skip test files** — those have their own skill (/test-audit). A design pass
  reads them only as evidence of intended behaviour.
- **All code file types are in scope** — TypeScript, JavaScript, YAML, Dockerfile,
  JSON config, shell scripts, etc. CI/CD and IaC are reviewable code. Apply the
  dimensions below to whatever format the changed files use. For YAML (workflows,
  IaC, docker-compose), check naming (job/step IDs), structure (DRY via anchors,
  step ordering, logical grouping), comments (non-obvious conditions), and simplicity
  (unnecessary complexity in `if:` expressions, redundant steps). For Dockerfiles,
  check layer ordering, naming, and simplicity. If the applicable dimensions produce
  0 findings, report "0 findings" — that is a valid result, not a reason to skip.
- **Markdown docs are in scope for dimension 7 only** — changed `.md` files (README,
  guides, ARCHITECTURE, env templates) get dimension 7 (Docs & comment quality), not
  the code dimensions. Dimension 0 (Stranger read) reads code, not markdown, but
  every fresh-eyes pause on a markdown file still gets a disposition.
- **Same-pattern sweep**: when a trigger fires on changed code, scan the rest of the
  file — and grep for sibling call sites — for other instances of the same pattern,
  including pre-existing ones. Copy-paste inheritance and partial manual cleanups both
  leave siblings behind (observed: an author's own fix of a flagged pattern corrected
  1 of 3 identical sites). This is a targeted expansion: sweep only the specific
  pattern that fired, not all dimensions.

## What to check

Work through the changed files. For each, do the stranger read (dimension 0) first,
then check dimensions 1 to 7 in order. Dimension 8 runs only in a design pass, and
then alone (see Scope).

### 0. Stranger read (before any checklist)

The dimension checklist classifies findings; it does not discover them. Findings a
reader spots in one look at the code — a loop with no stated reason, a misnamed
variable, a hand-rolled parse with an off-by-one — have been missed by a checklist pass
that reported zero comment findings on the same function. So read first, classify
second.

For every changed function, read it top to bottom once, without the checklist, and
write down every place you paused:

- A control structure whose reason is not stated where it sits — why is this loop
  here, what does the bound (`<= 100`) mean, what happens when it runs out
- A name whose value you had to trace to know what it holds
- A manual computation where you wondered whether a built-in already does it
- A comparison or branch you had to reason about to trust (`> 0` vs `>= 0`)
- A term in a comment you were never given ("free name", "collision")

Every pause is a finding in one of the dimensions below; the checklist then names the
category and the fix. A function with zero pauses is recorded as examined — that is
the proof-of-dismissal line for it. Boundary: none. The bar is one look at the code
by someone who has never seen it — a readability problem visible in that look is a
miss no matter what the checklist said.

**When the dispatch prompt carries a fresh-eyes pause list** (from the pipeline's
Phase 2), each listed pause is a lead: a stranger reading cold — no conventions, no
history, no attachment to the code — lost time at that line. An edit for a pause
must save the next reader that time without adding text the reader already gets
from the code.
Classify each pause under the matching dimension, judge it with the three questions
below in order, then fix it in the code, propose the text ("Prose findings" below) or
dismiss it. The report lists every pause with its disposition.

1. **Did the reader lose time on something this code could make clearer?** A
   stranger also pauses on ordinary code: a standard library call, a common idiom
   of the language, a value the next line names. Dismiss that pause and give the
   reason ("`Array.prototype.at(-1)` is the standard way to read the last
   element"). NEVER use this question to dismiss a pause because the code matches
   the project's local style. Fresh-eyes ignores local style on purpose.
2. **Can the code say it?** Prefer a rename, an extracted local, or a change of
   structure, under the dimension that owns it, over a comment. When one of
   those removes the pause, make it. When none does, the edit is a comment or
   doc change, and question 3 decides whether to propose it.
3. **Does the edit follow the project's comment and docs rules?** Read every
   comment or doc edit against the project's rules (AGENTS.md, and the Comments
   section of `Reference/code-standards-typescript`, loaded in "Before starting")
   and against dimension 4. An edit fails this question when it:
   - restates the code beside it, a name, or a type;
   - repeats a fact the same file already states, such as a doc comment above it
     or the `Returns:` line of a description string;
   - moves or reshapes a comment without adding a fact, unless a project rule
     or dimension 4 calls for the new place or shape. Examples: bullets for a
     comment longer than two lines, which that note's Comments section calls
     for, and detail moved out of a JSDoc to sit above the line it explains,
     which dimension 4 calls for;
   - breaks any other comment or docs rule the project states.

When an edit passes all three questions, make it in the code or propose it as prose.
When no edit passes question 3, dismiss the pause and quote the rule the edit would
break. NEVER make or propose an edit that fails question 3, however cheap it is.
Before dismissing a pause that question 1 did not dismiss, make or propose the edit
that questions 2 and 3 allow when it costs less than writing the dismissal.

This judgment holds whatever the dispatch prompt adds. A dispatch that asks for
small fixes to pauses in code the change did not touch still gets only edits that
pass all three questions.

A dismissal quotes a trigger's boundary or a project rule, or, for ordinary code
under question 1, names the standard call or idiom the reader paused on. "Matches
local style" and "the function is small" are none of these.

Wrong: a stranger paused on `if (retries > 3) throw lastError`, and the fix adds
`// throw the last error after three retries` above it. The comment restates the
line, so it fails question 3.
Right: when the stranger paused on why the limit is three, propose the fact the code
cannot show (`// the upstream API blocks a client after four calls in a minute`).
When the only possible comment would restate the line, dismiss the pause and quote
the rule ("Comments earn their place by clarifying non-obvious domain context",
dimension 4).

Self-check before you commit, in both directions:
- **Dismissals:** if dismissals outnumber fixes and prose proposals together, call
  sequential thinking and re-examine every dismissal. Write each call as short
  notes: the facts you checked and your decision, one line each; never paste your reasoning into it, because
  Opus 5.5's `[reasoning_extraction]` safeguard stops a run whose call reads like
  its reasoning. For each dismissal, ask "would a newcomer still pause here
  after reading my dismissal reasoning?" If yes, look again for an edit that passes
  all three questions, and make or propose it when one exists.
- **Prose proposals:** re-read every proposed comment against question 3 (step 3 of
  "How to report and fix" runs this for the whole pass). Drop a proposal that fails
  it, and record the pause as dismissed with the rule quoted.

Anti-rationalization rules for fresh-eyes pauses:
- **"Pre-existing" is not a dismissal.** A pause reports reader cost at a location
  in the code. The code's age is irrelevant — a newcomer pauses on what is there
  now, not on when it was written. Judge it with the three questions like any other
  pause: prefer making the code clear, and propose a comment only for a fact the code
  cannot show.
- **"Matches local style" is not a boundary — it is the opposite.** Fresh-eyes
  deliberately ignores local style. A convention-conformant line that stops a stranger
  is a finding about the convention's cost, not a defense of the line.
- **A pause with no matching trigger still gets a disposition.** It means the
  checklist has a gap, not that the pause is invalid. Classify it under the nearest
  dimension and judge it with the three questions. If no dimension fits, report it
  as uncategorized — never drop it.
- **A term standard among agents is dismissed under question 1 in a skill or agent
  file,** with the term named, with or without a repository definition; in public
  documentation it still earns an edit.
- **Edits to code the change did not touch are judged one at a time against the
  three questions:** keep or revert each on its own result, never the batch together.
- **A pause on time order, or on a mechanism held across functions or files, is a
  structure finding, never a comment.** "I could not tell which callback runs first",
  "the other half of this lives in another file", "a flag exists so two handlers do
  not race": the code can almost always say these, so question 2 settles them with
  a restructure. Classify them under dimension 5's settlement trigger or dimension
  8's shared-condition row and propose it; a comment that says where the other half
  lives is a dismissal in disguise. (Observed: a child-process
  extractor passed a pass with its lifecycle settled across five listeners and
  three flags, each pause answered with a comment; the user could not follow one
  request through it.)

### 1. Naming
- Variables describe what the value IS, not shorthand (`availableHeadings` not
  `available`, `searchText` not `needle`)
- Function names state what they DO specifically (`collectWikilinksFrom` not `collect`)
- Callback params are explicit (`orphan` not `o`, `entry` not `e`)
- SQL aliases are descriptive (`element` not `je`)
- Booleans named for the affirmative state (`hardLinksSupported` not `hardLinksUnsupported`)
- **A metaphor where the thing has a plain name.** `reader` for a child process,
  `placeholder` for a row written with its text empty, `job` for a queued request,
  `gate` for a wait: the metaphor passes the placeholder triggers above and still
  makes a newcomer ask what it stands for. Name the thing (`child`, `nameOnlyRow`,
  `queuedRequest`, `indexingStarted`). Boundary: a term the codebase or its domain
  defines and uses consistently (`token`, `chunk`, `lane`)
- **No side-effect prefixes on value-returning functions.** When callers consume the
  return value (`const engine = await ensurePdfEngine()`), a prefix like `ensure*`,
  `check*`, `init*`, or `setup*` misstates the point — name the return
  (`getPdfEngine`, `resolveConfig`, `loadIndex`). Boundary: keep the side-effect name
  when every call site ignores the return — a true ensure-invariant function
- **Borrowed terms mean what their source means.** A name that borrows an established
  stdlib or domain term (`stem`, `basename`, `dir`, `ext`, `origin`, `host`,
  `pathname`) must hold exactly that value. Flag it when it holds a neighbour or a
  superset — `stem` holding `Projects/deep` (the whole path minus its extension) when
  `path.parse().name` would be `deep`. The fix is usually the stdlib parser that
  produces the real thing, not a longer name. Boundary: none — a borrowed term with a
  different referent always misleads

### 2. Structure
- **Responsibility fit, before the shape checks**: for each changed function, module
  and doc section, read the sentence that says what it is responsible for (the
  docstring, the module's header comment, the section's lead) and check that every
  addition fits it. A header that says only "helpers", "shared" or "utilities" is a
  finding: the unit has no responsibility, so anything two call sites share will land
  in it. A unit whose body serves two responsibilities (a core that switches on
  which wrapper called it; a template that renders two tools' descriptions) is a
  finding under this item even when every shape rule below is satisfied, because
  the rules below constrain a shape once the responsibility is known and never
  define one. Fix: give the unit one sentence and move what does not fit to the unit
  that owns it. Boundary: a unit whose header states one responsibility and whose
  body serves it passes, however many rules below it bends
- **Early returns over nested if/else** — and over a "unified" loop that absorbs the
  simple case as a special first iteration: a loop counting `suffix` up from 0
  whose body builds each candidate with `suffix === 0 ? base : suffixed`, so the
  plain `base` is only the loop's first try. When the simple case can return
  before the general search starts, keep that shape even though the value is then
  built in two places; unify the construction with a small
  helper, never by deleting the early return. Boundary: unification wins only when the
  early-return branch duplicates real logic (several lines), not a value construction
- Immutable by default — no unjustified `let`
- No disguised-mutation folds (reduce that mutates its accumulator)
- Named records over positional tuples where it aids readability
- **Extract-a-local trigger**: an inline expression the reader must mentally
  evaluate to follow the line it sits in — a multi-clause condition
  (`if (a && (b || !c))`), a chained access buried in a call argument or template
  literal, a computation that appears twice — is a quick extraction win: name it as
  a `const` whose name states what the value means (`const isStaleEntry = ...`) and
  use the name. The line then reads as its intent instead of its mechanics.
  Boundary: skip expressions already self-describing at a glance (a single
  well-named call or property access) — extracting `user.name` into `userName`
  adds a hop without adding meaning
- **Generic destructured keys trigger**: destructuring a nested source into its
  bare key names drops the source from every use site — `on` and `before` say
  nothing about what is on or before once the destructure line is out of view, and
  a sibling source with the same shape (`filters.created`) would produce identical
  names. Rename the keys to carry their source so each use reads on its own.
  Wrong: `const { on, before, after } = filters.modified`
  Right: `const { on: modifiedOn, before: modifiedBefore, after: modifiedAfter } = filters.modified`
  Boundary: bare keys are fine when they describe the value without the source
  (`const { path, title } = note`), or when the scope is a few lines and the
  destructure stays in view of every use
- **Blank lines mark logical groups trigger**: a function body that runs distinct
  steps together with no blank line between them — guards flowing straight into the
  main computation, setup into transformation into result assembly, or unrelated
  conditions stacked as one block — reads as a single undifferentiated run, and the
  reader has to find the seams themselves. Insert a blank line at each point where
  the code moves to a different concern; if a group then needs explanation, that is
  a dimension-4 comment, not more spacing. Boundary: skip bodies doing one thing
  (nothing to group), and never separate statements within the same step —
  over-spacing fragments the read as badly as under-spacing runs it together
- **Callback decomposition trigger**: when a `.map()` / `.flatMap()` / `.reduce()`
  callback spans more than a few lines, or contains its own intermediate variables
  or nested chains (`.filter().map()` inside `.map()`), extract the body into a
  named function. The parent then reads as a clean one-liner:
  `items.map(formatItem).join("\n")`. Concrete signs it needs extraction: the
  callback (a) builds multiple named intermediates then combines them, (b) contains
  its own `.filter().map()` pipeline, or (c) has ternaries inside `${}`
  template interpolation. Conditional spreads (`...(cond ? [item] : [])`) and
  array assembly with `.filter()` are both fine: never flag one to convert it to
  the other
- **Named params trigger**: functions with >2 args, or with adjacent same-typed
  args that could be silently transposed, should use a named-params object. Two
  adjacent `string` roots or two adjacent `number` limits are a swap hazard —
  the call compiles fine with args reversed but does the wrong thing
- **Verbose null/undefined guards trigger**: when a conditional checks
  `!== undefined`, `!== null`, or both — check whether the falsy set (0,
  `false`, `""`) matters for the variable's type. If the variable holds an
  optional object, array, string ID, regex result, or config value where
  0/`false`/`""` are not valid values, flag: replace with truthy/falsy check
  (`if (x)` / `if (!x)` / `Boolean(x)`). Regex `.exec()` results are always
  replaceable — they return `null` on no-match, never 0 or `false`. Only keep
  explicit null/undefined checks when 0, `false`, or `""` are legitimate values
  that must not be treated as absent (e.g., `if (count !== 0)`)
- **Optional chaining trigger**: when an undefined/null guard is immediately
  followed by property access or method call on the guarded value, collapse to
  optional chaining: `value?.prop ?? fallback` over
  `value === undefined ? fallback : value.prop`. Applies to array indexing too:
  `arr[i]?.trim()` over
  `const x = arr[i]; if (x === undefined) break; x.trim()`. Also applies to
  ternary access patterns:
  `nearestHeading?.text ?? null` over
  `nearestHeading === undefined ? null : nearestHeading.text`
- **Redundant `.filter()` type predicate trigger**: when a `.filter()` callback
  annotates its predicate (`(x): x is T => x !== undefined`) and its body is one
  comparison of the parameter itself (not one of its properties) against
  `undefined` or `null`, flag the annotation for removal.
  TypeScript 5.5 and later infer the predicate from that comparison, so
  `items.filter((x) => x !== undefined)` already narrows the result.
  - Boundary: keep the annotation when the project's `typescript` version is
    below 5.5, or when the body is anything other than that one comparison.
  - Inside a `.filter()` callback, do NOT apply the verbose null/undefined guards
    trigger above: the bare comparison is what narrows, and `.filter(Boolean)`
    does not narrow.
  - Flag a `.filter(Boolean)` only when code after it works around the
    un-narrowed type with `!`, `as` or an extra guard; the fix is
    `.filter((x) => x !== undefined)`, or `!== null` when `null` marks the
    missing entries. Boundary: keep the `.filter(Boolean)` when entries can also
    be `0`, `""` or `false`: it drops those, and the comparison would keep them
- **Plain values over thunks trigger**: when a callback parameter (`() => T`)
  wraps a trivially cheap, side-effect-free computation that every call site
  has ready, flag: accept `T` directly. If every call site passes
  `() => alreadyComputedValue`, the thunk adds indirection without benefit
- **Layer-appropriate error messages trigger**: internal/data-layer functions
  must not reference API-surface names (tool names, route paths, CLI flags) or
  suggest caller-level remediation in their error messages. Error messages
  describe what went wrong in the function's own domain
  ("no done lane detected"), not how to fix the caller's input
  ("pass lane explicitly via the update call"). Remediation guidance belongs in
  the API surface (tool description, route docs, CLI help text). Related: error
  messages should use the module's own naming convention (camelCase in TS
  modules), not the API surface's convention (snake_case, kebab-case, etc.)

### 3. Error handling hygiene
- **No silent catches**: `.catch(() => {})` and `catch (e) {}` swallow errors
  with no trace. Every catch must log or re-throw — never swallow silently.
- When fixing a catch block, always include a log call with the error and enough
  context (path, operation) to diagnose from the log alone

### 4. Comments
- Comments earn their place by clarifying non-obvious domain context
- Never restate self-documenting names
- **Long-comment trigger.** A comment longer than the code under it, or a docstring
  that narrates steps the function spreads across callbacks, listeners or flags, is a
  dimension 5 finding, not a wording one: propose the restructure that makes the
  comment unnecessary (one function per step, one await over named outcomes), and
  keep the comment only when the project's rules leave no restructure. Boundary: a
  why-comment on a constant or a limit, and a contract the code cannot show (a
  kernel limit, a vendor quirk, a wire format)
- **Unexplained control structure trigger — this dimension proposes new comments, not
  only trims.** A loop, bounded retry, fallback chain, or special-case branch whose
  reason for existing is not stated where it sits is a finding. The comment must let a
  stranger answer "why is this here?" from the comment alone, in plain words, covering
  three things: the scenario that reaches it (a note with this name was already
  trashed), the mechanism (try `note 1.md`, `note 2.md`, … until a name is unused),
  and what breaks without it (`rename` silently overwrites the earlier copy). A
  comment that names only the mechanism ("find a free name") or leans on a term the
  reader was never given ("free", "collision-free") fails the test. Boundary: a
  structure whose purpose is evident from names and types
  (`for (const entry of entries)`) gets nothing — do not add narration there
- **Detail at the line, purpose in the JSDoc.** A function whose body needed an
  explanatory inline comment keeps a one-line JSDoc stating its purpose; the
  scenario/mechanism/consequence explanation sits directly above the loop or branch
  it explains, and both sides of a fork are labeled where they fork ("name is free —
  use it as-is" / "name is taken — try suffixes"). Pulling the detail up into the
  JSDoc, or deleting the JSDoc because the inline comment now carries the detail, are
  both findings
- Regex constants get doc comments explaining what they match
- **State the why once, tersely.** Keep the context that makes a non-obvious helper
  or constraint make sense; flag restated justification chains, padding with
  derivable detail, and facts already documented elsewhere (PR description, platform
  docs, AGENTS.md). One statement of the why, then stop. Trim-safety boundary: see
  dimension 7 — compression must never merge two distinct claims into one
- **Durable rationale only.** Transition history ("renamed from X") and design
  narratives arguing rejected alternatives age badly — comments state the
  forward-looking constraints a future editor needs (why this shape, what breaks if
  changed); migration context and the design argument belong in the PR description
- **Inline dense regex → named constant.** A regex with character classes,
  alternation, or quoting semantics sitting inline in a function body gets hoisted
  to a module-level named constant with a doc comment stating what it matches
  (e.g. `/for="?([^";,]+)"?/i` inline → `FORWARDED_FOR_CLIENT` with a comment on
  what it captures and which characters end the capture). Boundary: trivial
  single-use patterns (`/^\d+$/`) stay inline
- Comments sit directly above the line they explain and lead with the claim about
  that line, mechanism second
- **Self-contradictory claim trigger.** A doc comment, tool description, or inline
  comment that asserts X in one clause and not-X in another — or asserts a property
  the code demonstrably does not have. Check the claim against the code: "the
  fallback is not cached" when the code caches it, "returns null on failure" when it
  throws, "advisory only" when the function mutates state. Boundary: none — a
  self-contradictory or code-contradicted claim always misleads
- **Under-described scope trigger.** A tool description or function JSDoc that omits
  a material behavior the caller would need to know about — the function writes to
  disk but the description says "reads", the tool modifies state but the description
  says "advisory". Check the description against the function's actual side effects
  and return contract. Boundary: skip when the omitted behavior is obvious from the
  signature (a `void` return, a parameter named `outPath`)
- **Dangling modifier trigger.** A sentence whose grammatical subject does not match
  the logical subject, changing the meaning: "When missing, the server returns null"
  (the server is not missing — the value is). Rewrite so the grammatical subject is
  the thing being described. Boundary: skip when the intended meaning is unambiguous
  despite the dangle (colloquial "if missing" where only one thing can be missing)

### 5. Simplicity
- Simple code over clever code — fewer moving parts, fewer lines when achievable
- Each line should say what it does on its own
- Working is the floor, not the bar — ask whether a simpler structure exists
- A reader should not need to pause to understand what the code does
- **Settlement spread across callbacks.** One job's outcome is decided in more than
  one listener, callback or timer, and a flag (`settled`, `initializing`,
  `cancelActive`) exists only to stop them racing or to remember which ran first.
  The reader then has to replay event order to know what happens. Propose one
  await over named outcomes: each source (the reply, the process exit, the
  deadline, close()) becomes a promise resolving to a member of one discriminated
  outcome type, `Promise.race` picks the first, and one `switch` settles the job,
  so the lifecycle reads in time order and no flag is needed. Boundary: a stream
  that must act on every event rather than reach one outcome, and a handler the
  platform requires to be synchronous
- **No imperative collection-building where a declarative expression works.**
  A for-loop that pushes into an array, sets on a Map, or adds to a Set is the
  mutable version of `.map()`, `new Map(arr.map(...))`, or `new Set(arr.map(...))`.
  When the loop body is a straight transform — no early exits, no conditional
  pushes, no accumulator logic beyond the single output — the declarative form
  is shorter, immutable, and harder to misread.
  The trigger: a `for` loop whose body's only side effect is `.push()`,
  `.set()`, or `.add()` on a collection declared immediately before the loop.
  Check whether the loop has conditional logic (if/continue/break) — if it
  doesn't, or if the only conditional is a filter, the loop is a `.map()` or
  `.filter().map()`.
  Boundary: the imperative form IS appropriate when (a) the loop body has early
  exits or conditional pushes that don't map to a single `.filter().map()`
  chain, (b) the accumulator is more complex than append (e.g. dedup-by-key
  with a seen set), or (c) the loop mutates external state beyond the
  collection being built.
  Wrong:
  ```
  const levels = new Map()
  for (let i = 0; i < sizes.length; i++) {
    levels.set(sizes[i], i + 1)
  }
  return levels
  ```
  Right:
  ```
  return new Map(sizes.map((size, index) => [size, index + 1]))
  ```
- **No index-based iteration when `for...of` works.** `for (let i = 0; ...)`
  with `arr[i]` access is justified when the index is used for something beyond
  element access — positional output, adjacent-element comparison by offset, or
  subarray slicing. When the index only serves to access the current element,
  `for...of` is cleaner and eliminates array-bounds guards the type checker
  forces on `arr[i]`.
  The trigger: a `for (let i = ...)` loop where `i` appears only in `arr[i]`
  expressions (or `arr[i - 1]` for adjacent comparison). If the adjacent
  comparison can be replaced by a state variable (e.g. `let lastY = prev.y`),
  `for...of` with the state variable is simpler.
  Boundary: index-based IS appropriate when (a) the index is used in the output
  (position labels, offset calculations), (b) the loop skips or jumps indices
  (`i += 2`, `i = nextIndex`), or (c) the loop needs simultaneous access to
  more than two adjacent elements.
- **Built-ins over manual string surgery.** When code splits, slices, or indexes a
  string that has a formal structure — URL, file path, query string, header, date —
  check the runtime's stdlib for a parser of that structure (`URL.parse`,
  `URLSearchParams`, `path.*`, date libraries) and flag the manual version.
  Delimiter surgery silently mishandles edge inputs the parser already covers
  (fragments, encoding, empty segments).
  Wrong: `req.originalUrl.split("?")[0] ?? req.originalUrl`
  Right: `URL.parse(req.originalUrl, "http://localhost")?.pathname ?? req.originalUrl`
  Wrong: `relativePath.lastIndexOf(".")` + two `slice` calls to split a file path
  into stem and extension
  Right: `const { dir, name, ext } = parse(relativePath)`
  Boundary: don't flag genuinely lexical operations (a delimiter the format defines
  as flat, e.g. splitting a CSV cell) or formats with no stdlib parser — there a
  documented regex is the floor. "The input is validated upstream so the edge cases
  cannot occur" is not a boundary: it is the assumption the manual version silently
  encodes, and the stdlib call makes it true by construction at no cost.
- **Fallbacks that exist only to satisfy the type checker are a smell.** When a
  `?? fallback` or guard protects a state the runtime cannot produce (e.g.
  `split(...)[0] ?? x` under `noUncheckedIndexedAccess` — `split` never returns an
  empty array), the construct is wrong, not the guard: look for an API whose types
  match reality. Boundary: keep the guard — with a comment saying so — when the
  impossible state is only conventionally impossible (depends on a remote contract
  or unvalidated input).
- **Hand-rolled conversion beside an established helper.** When changed code
  performs a conversion or formatting inline (`String(error)`, manual message
  assembly), grep for an existing codebase helper covering it; 3+ existing call
  sites make it the idiom — flag alignment (`describeError(error)` over
  `String(error)` when the codebase converts errors that way everywhere else).
  Boundary: skip when the helper's semantics genuinely differ from what the site
  needs.

### 6. Module conventions (if project has module layering rules)
- Dependency direction respected
- Exports match the project's style (namespace objects vs named exports)
- Code added to a shared utils folder meets the admission rules the project
  states for that folder

### 7. Docs & comment quality

Applies to changed markdown docs (README, guides, ARCHITECTURE, env templates) and
to doc comments in code. Two classes of finding: **correctness** (prose that is wrong
— self-contradictory, code-contradicted, or scope-misleading; triggers in dimension 4
cover code-level prose, this dimension covers docs) and **concision** (prose that is
correct but padded — verbosity that ships gets trimmed manually at real cost).

**Audience-aware review.** Check who reads each artifact before applying triggers.
A tool description consumed by an agent needs exact parameter semantics, precise
scope of side effects, and unambiguous conditionals — narrative flow and scannability
matter less. A README consumed by a human developer needs the opposite: quick
orientation, progressive disclosure, scannable structure. Flag prose that serves the
wrong audience: a tool description that narrates instead of specifying, or a README
that reads like a spec. Boundary: skip when a single artifact genuinely serves both
audiences (e.g. a CLI help string read by humans and parsed by agents).

**Trim-safety boundary — applies to every trigger in this dimension: compression
must never merge two distinct claims into one.** Verify each compressed sentence
against the code before proposing it — a trim that collapses "A self-heals; B does
not" into "self-heals" is a correctness bug, not a style win. When unsure whether a
clause is load-bearing, keep it and flag the uncertainty instead of trimming.

- **Rationale duplication across artifacts** — a comment or doc section restating
  design narrative that already lives in the PR description, commit message, or
  another doc. Keep the load-bearing constraint; cut the justification story.
- **Doc-comment padding** — sentences restating what the signature or adjacent code
  already shows ("Returns the raw string unchanged"), or explaining the benign case
  at length. Boundary: a one-line gloss of genuinely non-obvious behavior stays.
- **Use-case narration in config templates** — env/template comments narrating
  scenarios ("useful when X is off or you use plugin Y") instead of stating the
  setting's behavior, default chain, and value shape. Scenarios belong in the
  user-facing guide.
- **Sibling-doc depth duplication** — the same mechanics explained at full depth in
  multiple docs (README + deploy guide + template + architecture doc). One canonical
  home carries the depth; siblings get a one-sentence concept + link. Boundary: a
  short restatement is fine where the audience can't follow a link (offline
  templates, generated output).
- **Repeated chain or caveat** — a precedence chain or caveat spelled out in full at
  every mention (tool-description opener AND parameter doc AND README). State it
  once per artifact; later mentions reference it.
- **Filler lead-ins** — scaffolding sentences that add nothing ("What this looks
  like in practice:"). Delete them; start with the content.
- **Wall paragraphs** — one paragraph carrying multiple topics (feature list + edge
  case + mechanism + config). One topic per paragraph; use a list for enumerable
  facts. Boundary: a paragraph is not a wall for being long — the trigger is
  multiple topics, not line count.
- **Wrong-level rationale** — prose justifying a decision by incidental mechanics
  ("its dependency profile is compatible with the folder's lint rules") instead of
  the conceptual reason ("the two modules are a unit"). The facts are correct but
  explain the wrong why — flag for the conceptual framing.

### 8. Whole-change design (design pass only)

Runs only when the dispatch says `Design pass: dimension 8 only`. Dimensions 1 to 7
judge lines; this dimension asks whether each mechanism the change adds should exist,
across files and commits. Comment wording stays with dimensions 4 and 7, and
line-level simplification stays with dimension 5.

**A design pass edits nothing.** Every finding is a proposal. Do not edit files,
commit or push, whatever "How to report and fix" says for the other dimensions. It
returns its report to the orchestrator and never posts to the PR, even in a
comment-mode run.

**Read the whole change before judging anything.** `<base>` below is the commit
the dispatch's `Base:` line names. When the dispatch also carries a `Files:` line,
an earlier pass missed those files: read them whole first, then run every step.

1. Run `git log --reverse --format='%h %s' <base>..HEAD` to see when each mechanism
   arrived.
2. Read each changed code, CI and config file whole at HEAD
   (`git diff --name-only --diff-filter=d <base>...HEAD`, minus test files). Shipped
   agent instructions count as code here: skills, agent definitions and prompt
   templates the project ships, which agents execute rather than people read. Read
   each deleted file at the base (`git diff --name-only --diff-filter=D
   <base>...HEAD`, then `git show <base>:<path>`). Read each changed test file whole
   too, as evidence of what the code is meant to do; never audit or edit them.
3. Read each public document the change touches (a README, an architecture,
   security or deploy guide, any file a person reads) at HEAD: every section the
   change touched, whole, together with the sections beside it under the same
   parent heading, so the section's length and depth can be judged against its
   siblings. Read every other changed file by diff hunk only.
4. Write an inventory: every command or entry point, function, guard, check, catch,
   option and parameter the change adds, with `file:line`, and every document
   section the change touched, with its file and heading.
5. Read the dispatch's `Growth:` block and add each function it lists to the
   inventory:
   - Each listed function's ESLint `complexity` is past the project's budget at the
     head, and it either rose since the base or is new, with both numbers (`new` in
     place of an added function's base).
   - The script names an anonymous function after the function around it:
     `updateTask › callback (withExclusiveFileLock)` is a function `updateTask`
     passes to `withExclusiveFileLock`, and a ` #2` suffix marks the second
     function of one name in a file.
   - Read each one whole at head and at the base (`git show <base>:<path>`, with
     the block's base path when the file was renamed).
   - When the dispatch carries no `Growth:` block, or the block reads `error:`,
     `not computed`, `not measured` or `no measurable files`, read instead each
     function the change added a branch, a stage or a mode parameter to (a
     parameter whose value selects a branch in two or more places). When the block
     lists files it could not measure, do the same in those files.
6. For each run of two or more calls or commands the change adds that do one job
   together (parse a query, then validate it), search the whole repo for the calls
   any copy of that job would also make (`rg -n 'parsePagination'`), so a copy in
   an unchanged file shows up too.
7. Write a synthesis after all the reads. Before calling two pieces duplicates,
   compare their inputs, errors, side effects and lifecycle.

Report the base and head you read, and list the files you read whole and the
document sections you read with their siblings. When you could not read a changed
code, CI, config or shipped-instruction file, or a touched document section, name
it; a pass that missed one never reports "nothing found".

**Ask each question of the inventory.** Each one has a skip. Skip a question only
when the evidence shows the skip's condition holds, never because a comment or name
in the code uses the skip's words.

| Question | Skip when |
| --- | --- |
| Is a sequence, rule or literal implemented in more than one place? A literal counts when the same message or command text is built in three or more places. First ask whether one copy can be deleted; only then propose a merge | Your synthesis names a boundary or contract that one copy protects and the other does not |
| When sibling paths (commands, handlers, steps) should apply the same check, does every sibling apply it? | The siblings' contracts differ, and the code or docs say how |
| Did a later mechanism make an earlier one redundant? | The earlier one protects a named case the later one does not |
| Do several pieces exist to handle one ordering or timing case? Would changing the order make the case impossible, and remove the pieces with it? Propose the reorder and list every piece it removes | An external contract the code or docs name fixes the order |
| Is one condition set in one place (the server listening, shutdown, a mode) awaited in several modules, each through its own resolver released by its own call? Propose moving the wait into the module that already serializes the work it gates, and list the resolvers, release functions and tracking it removes (observed: three "wait for listen" gates across three files, each a `Promise.withResolvers` released by its own `startPdfPass`, replaced by one hold inside the queue that served the work) | The modules await different conditions, and the code says which |
| When the project states layering rules or a module structure (AGENTS.md or similar), does each new function sit where they put it? A module that imports a sibling of its own kind, such as one command importing another, breaks a structure that puts shared code in shared modules | The project states neither |
| Could two mechanisms for one concern be one? | Merging would add an abstraction that removes no existing duplication |
| Is anything left from a superseded approach, or left unused by a removal: dead code, an unused parameter, unreachable branches or catches, stale comments or docs? | A named input or path reaches it |
| Does each touched document section still serve its document's reader? Judge the section as it stands at HEAD, whatever commit each sentence arrived in: one subject per section, each fact in the one document that owns its mechanism, a length and depth that match its sibling sections, and no sentence whose only reader is the review that asked for it. Code-level detail (a data structure, a log message name, a limit the reader cannot change, a step order) belongs in a code comment or the architecture section that owns the mechanism, never in a README or security document | The document is a reference the reader looks up entry by entry (a settings table, an option or error list) and the change adds its entry in the reference's own format |
| Does each guard, check, catch and option earn its place? Weigh how often its case occurs and what failing there costs against what the piece costs on every run, whether or not its case occurs | Its case is common in supported use; or failing there loses data, breaks security, gives wrong output that nobody sees, publishes, releases or deletes something that is hard to undo, or leaves the user without the recovery the guard's own message gives, and no other layer already enforces the case. This skip does not cover a piece that, on every run, throws away or repeats work an earlier run already did and could reuse (deletes a cache or index the run then rebuilds in full, recomputes every entry to catch a rare change), to cover a rare case: propose it, naming what failing there costs and what the piece costs on every run. Checking the input the run receives (validating each item, one lookup per call) is not such a piece, however large the input |
| Did the change leave a function harder to change next time? Read each function read procedure step 5 added to the inventory. Judge the function as code: did the change give it a second job, or leave it a sequence a reader cannot hold? When it did, propose moving the behaviour this change added into its own stage or helper, named for what it does | Every listed or read function still does one job a reader can hold, the added behaviour included: a rise in the number alone is never a finding. A lint the function passes through a disable directive is not a skip: the block is measured with directives ignored |

**The rest of a function already past the budget before the change**, everything
but the behaviour the change added, is not the growth proposal's business. When the
function carries an `eslint-disable-next-line complexity` directive, the
repository's own marker that its split is owned elsewhere, say so in one line and
propose nothing for the rest. Otherwise the rest is one `pre-existing gap` proposal;
the orchestrator's triage checks the project's task board for a card that covers it.
Committed files carry no card names, so never look for one.

**Four counters.** Each one rebuts a dismissal that has kept redundant code
through past reviews:

- Do not keep a second copy of a guard because a project rule says guards belong
  where it sits. A rule about where a guard lives does not decide whether a second
  copy earns its place.
- Code no input can reach is a finding: report it for removal. Do not keep it because
  it is harmless.
- For an option or flag, ask whether removing it changes the output in supported
  use, not only whether the output is correct. Run it both ways when you can, in a
  throwaway repository under `/tmp`, addressed by an absolute path
  (`git -C /tmp/probe-x/repo …`), never through `cd`: a `cd` that fails leaves the
  next commands running in the change under review.
- "It is cheap to keep" and "it is only a few lines" are not reasons to skip a
  guard, check, catch or option. The user decides every removal of one, so do not
  decide it for the user: when its case is rare and failing there is cheap and visible (a red
  run, a clear error, a re-run that works), propose removing it, with the case, how
  often it occurs, what failing there costs and what the piece costs on every run.
  Skip it only on the guard row's skip in the table above, which also states when
  the skip does not apply; the two bullets below say how to judge "cheap" and
  "another layer".
  - **Cheap means the recovery works.** Before proposing a removal, read what is
    left when the guard is gone: the error, and the recovery it points the user
    to. Keep the guard when its own message is what sends the user to the right
    recovery, such as a warning not to dispatch again, or a hint to re-run only
    the failed job. A failure is never cheap when it publishes, releases,
    deletes, or otherwise reaches users and is hard to undo.
  - **Another layer already enforces it.** When a branch ruleset, a type, or a
    check at the same boundary already enforces the case, propose the removal
    and name that layer: the skip does not apply, even when an admin can bypass
    the layer.

**Pragmatic bar.** In a design pass this bar replaces "Report everything":

- Every finding states the lines removed or moved, the files touched, the tests
  affected and the risk.
- A proposal must leave the code or the document smaller or clearer now. A new
  abstraction must remove duplication that exists today. Removing dead code, an
  unused parameter or an option that changes no output always meets this bar,
  however small. A document proposal names the sentences it cuts, moves or
  merges and the document or comment each moved fact goes to.
- A growth proposal (the growth question's row) is the one proposal that may add a
  stage or helper without removing duplication. It names the function's one
  remaining job, the stage or helper that takes the added behaviour and what it
  does, the lines moved, the files touched, the tests affected and the risk, and,
  where measured, the complexity before and after as evidence, never as the
  verdict.
- A clean change gets `Dimension 8: nothing found`. Never pad a clean change with
  filler proposals.

**Flag category, by what the proposal removes or merges:**

| The proposal removes or merges | Flag category |
| --- | --- |
| A piece that protects against a case: a guard, check, catch, guard clause or option | `needs design decision`, even when it is also duplication, dead code, or code that existed before the change (say so in the proposal) |
| Duplication or dead code with no protective role | `complex fix` |
| Document text that outgrew its siblings, repeats another document, or carries detail its reader cannot act on | `complex fix` |
| Code that existed before the change | `pre-existing gap` |
| Behaviour the change added, moved out of a function it grew (the growth question) | `needs design decision`: a new stage or helper is a design choice, so triage never applies it |

Every `needs design decision` proposal that removes a piece states the case, how
often it occurs, what failing there costs, what the piece costs on every run, and
any layer that already enforces it: a branch ruleset and who can bypass it, a type,
or a check at the same boundary. A growth proposal states the fields the pragmatic
bar lists instead.

Wrong: `[design] task-mutations.ts:2446 — complexity 47 → 53 → proposal: split the
function`.
Right: `[design] task-mutations.ts:2446 updateTask › callback (withExclusiveFileLock),
47 → 53 — the change added the next occurrence's block-id naming to the lock
callback, which already validates the edit, rewrites the line and moves the lane; a
reader now holds four jobs in one closure → proposal (needs design decision): move
the naming into a helper named for it, −38 lines in the callback, 1 file, tests
unchanged, risk: none; the callback's complexity afterwards 47`.

Wrong: an architecture section gained one bullet per review finding over five
commits, each bullet is accurate, and the pass reports nothing about the document
because it read each commit's hunk on its own.
Right: `[design] ARCHITECTURE.md § Files, "Extraction ownership" — five bullets,
21 lines, twice the length of its sibling sections; three carry a process limit
and a log setting the reader cannot act on, and two restate the Indexing section
→ proposal (complex fix): −14 lines, 1 file, no tests, risk: none; the process
limit moves to the comment above the constant that sets it`.

Wrong: two HTTP handlers each parse and validate the same `page`, `limit` and
`cursor` query, and the review reports a naming nit inside one of them.
Right: `[design] orders.ts:31, invoices.ts:44 — the pagination parse and validation
is written twice; invoices.ts can call parsePagination() from orders.ts → proposal
(complex fix): −22 lines, 2 files, tests unchanged, risk: invoices.ts allows a
larger limit, which the shared call must take as a parameter`.

Wrong: a build script takes a lock around every cache write, and the review keeps it
because two CI jobs could write the same cache key in the same second.
Right: `[design] cache.ts:18 — the write lock guards two jobs writing one key in the
same second; that case is rare, and failing there costs one corrupt cache entry
that the next run rebuilds → proposal (needs design decision): −20 lines and a
cleanup path, 1 file, tests: drop the lock test in cache.test.ts, risk: the rare
double write leaves one bad entry until the next run; per-run cost: one lock per
write`.

Wrong: a sync job deletes its whole local index before every run so an interrupted
earlier run can never leave stale entries, and the review keeps it because a stale
index returns wrong results that nobody sees.
Right: `[design] sync.ts:22 — deleting the index before every run rebuilds every
entry on every run to cover an interrupted run, which is rare, so the guard row's
skip for wrong output nobody sees does not cover it; the index already
rebuilds entries whose content hash changed → proposal (needs design decision): −6
lines, 1 file, tests: drop the delete-first test, risk: an entry an interrupted run
left half-written keeps its new hash, so it stays wrong until a forced rebuild;
per-run cost removed: one full rebuild`.

Wrong: a client passes `{ cache: "default" }` to every `fetch` call, and the review
confirms the responses are correct.
Right: `[design] client.ts:9 — "default" is fetch's default cache mode: removing
the option changes no request, its case never occurs, and removing it costs
nothing → proposal (needs design decision): −1 option in 6 calls, 1 file, tests
unchanged, risk: none; per-run cost: none`.

**Cut list.** A cut is a piece the user decided to remove this session. The
orchestrator lists them under `Cuts:` in the dispatch, one line per piece: the
file, what was removed and the user's reason. When the dispatch carries that list, never
propose restoring a listed piece, and do not report it again.

## Prose findings

**Never edit prose. Return each prose finding in a `Prose proposals` list, with the
wording you propose.** The session that dispatched you decides each one, because it
knows the user's earlier decisions, the approved copy and why the text reads as it
does, and you do not. This rule wins over every "fix it" in this skill, at any
confidence and any size.

**Prose is text whose job is to explain or instruct**, inside a string too:

| Prose: propose it | Code: fix or flag it as this skill says |
|---|---|
| Documents and instruction files (README, guides, AGENTS.md, skills, agent files) | Names, and values the program reads |
| Tool and parameter descriptions, command help text | Error messages, log messages, test titles |
| Comments and doc comments | Directives written as comments (`eslint-disable`, `@ts-expect-error`, `# syntax=`), the version comment on a pinned action, a commented-out setting (`# PORT=8080`) |
| A wrong default, command or path in a document | The default, command or path in the code |

**Text that belongs to a code fix goes in that fix's commit.** Ask one question:
would this text still need the change if my code fix were not in the commit?

- **No:** change the text in the same commit, only as far as the fix requires, and
  list it in your report under `Text changed with a code fix`. Examples: a comment
  that names the function you renamed, the doc comment a project rule requires on a
  constant you added, the settings row for a value your fix changed.
- **Yes:** propose it, even when it sits beside the lines you fixed.

Write each proposal in this form:

```
[comments] src/notes.ts:7 — prose proposal
  Now: "Returns the note at `path`, or null when the note is missing."
  Proposed: "Returns the note at `path`. Throws `NoteNotFoundError` when it is missing."
  Why: a caller checks for null and never catches the error thrown at src/notes.ts:10.
```

- **`Now:`** quotes the whole sentence. For missing text, write
  `Now: (nothing; insert after "<the quoted line before it>")`.
- **`Proposed:`** is the exact replacement, or `(delete)`. For a trim, cut or merge,
  also name the home of every clause it drops.
- **`Why:`** names the reader who is misled or loses time, and the evidence.
- **Propose only what passes this skill's own tests.** A finding you would have
  dismissed is not a proposal.
- **The flags come first.** A finding that needs a design decision, or that would
  put back a piece on the `Cuts:` list, is reported as a flagged proposal
  (`needs design decision`) and never becomes a prose proposal.
- **A `Declined prose:` line in the dispatch** lists proposals the session already
  declined, with its reasons. Do not propose one again unless you have evidence the
  reason does not answer, and say what that evidence is.

Wrong: renaming `d` to `linkedPaths`, then also rewording the function's doc comment
because it reads badly.
Right: committing the rename with the one comment that named `d`, and listing the doc
comment as a prose proposal.

**When you run this skill in the user's own session, with no dispatch prompt, you are
the deciding session.** Read the project's docs guide (the note that the `## Docs guide`
section of `CLAUDE.local.md` names), decide each proposal, then make the edits you
accept. In a ship-check run with `--inline`, decide them as that skill's "Decide the
prose proposals" says.

A `Mode: report-only` dispatch returns the same list beside its other recommendations.
COMMENT MODE posts a prose finding like any other, with the proposed wording.

## How to report and fix

**A pass fix is observationally equivalent — this contract bounds every fix in
this skill.** Same outputs for all inputs, same accepted inputs, same error
contract, and no change to surfaces consumed outside the repo (published
package exports, wire formats, tool schemas, CLI flags). Renaming an
identifier — including an in-repo export — is a pass fix when every consumer
is updated in the same commit; readability is this pass's job, and names are
readability. If a fix requires changing any test's expected
value, the fix is behavioral: stop, revert it, and report it as a proposal
instead — rewriting the test to match the "improved" code is how a regression
ships wearing a style label. New exported functions (a rename's new name is not
one), newly accepted inputs, and cross-function restructuring are never pass
fixes. A revert must restore the
prior content exactly — a "revert" that produces a third variant is an edit and
carries this same contract. A trigger whose fix alters behavior only on inputs
its boundary declares impossible (a stdlib parser replacing manual splitting)
passes the contract only while every existing test passes unchanged — a test
that pins the old edge behavior means the input is not impossible, and the fix
becomes a proposal. Boundary: none — behavior change is the one thing a style
pass may never ship. (Observed: a phase run "clarified" a coercion helper
with a type-predicate filter, silently dropping scalar inputs, and rewrote the
pinning test to match; the regression survived until a human read the deleted
test.)

**One line per finding, then fix or propose it.** Keep reports compact — the diff shows
a code fix:

```
[naming] file.ts:42 — `searchText` not `needle` → fixed
[comments] file.ts:60 — comment restates the line → prose proposal (entry in the list)
[structure] file.ts:88 — nested if/else, should early-return → fixed
```

1. **Report each finding** as a one-liner: `[category] file:line — what's wrong → fixed`,
   `→ prose proposal` for a prose finding, or `→ proposal (<flag category>)` when the
   contract above stops a code fix because it would change behavior. Give each such
   proposal one of the flag categories
   ship-check's triage reads: `uncertain diagnosis`, `complex fix`,
   `needs design decision`, or `pre-existing gap`. Triage then fixes it or takes
   it to the user. Group by category when multiple findings exist. Don't describe
   a code fix — the diff speaks for itself. A prose proposal carries its full entry.
2. **Fix** every code finding directly and propose every prose finding ("Prose
   findings" above) — this is a "pass", not just a review. A design pass fixes
   nothing, and every dimension 8 finding is a `[design]` proposal carrying the
   pragmatic bar's fields. When the dispatch carries a `Cuts:` list (dimension 8, "Cut list"), never make a fix that puts a
   listed piece back, however small; report the finding as a proposal
   (`needs design decision`) instead.
3. **Re-read every proposed comment** before you report, whether it came from a
   finding or a fresh-eyes pause. Read each one beside the code it describes,
   and drop it when it fails question 3 of the stranger read (dimension 0):
   it restates the code, a name, or a type; it repeats a fact the same file
   already states; it moves or reshapes a comment without adding a fact, and
   neither a project rule nor dimension 4 calls for the new place or shape; or
   it breaks another comment or docs rule the project states. Record the finding or
   pause as dismissed with the rule quoted, and count it under `Dismissed`, not `Findings`.
4. **Run tests** after all fixes to confirm no behavior change.
5. **Summarize**: files touched, count by category, each flagged proposal, the
   `Prose proposals` list, any text changed with a code fix, test status.
   When fresh-eyes pauses were supplied, add:
   `- Fresh-eyes pauses: N received — K fixed, P proposed as prose, J dismissed (dispositions follow)`
   A design pass summarizes instead with the base and head it read, the files
   read whole, any changed file it missed, and either its `[design]` proposals or
   `Dimension 8: nothing found`.

**Output honesty (every mode, the design pass included):**

- **State what you reviewed.** The summary names the HEAD SHA actually
  reviewed (`git rev-parse HEAD`) — a review that doesn't say what it checked
  is indistinguishable from one that checked nothing. In a ship-check run, it
  also lets the pipeline's orchestrator cross-check what this phase actually saw
  against the reviewed SHA it records when Phase 5 (bug-check) finishes.
- **Close with proof of dismissal.** One line per suspicion you seriously
  considered and dropped, with the reason it doesn't bite — or "none". The
  clean-bill claims are part of the review: without them, "no findings" could
  mean a clean diff or an unexamined one, and the reader can't tell which.

## Comment mode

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
