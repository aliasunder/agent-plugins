# Dimension 8: Whole-change design (design pass only)

The code-quality skill's eighth dimension, which `SKILL.md` names and points here. Dimensions 1 to 7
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
| When the project states layering rules or a module structure (AGENTS.md or similar), does each new function sit where they put it? A module that imports a sibling of its own kind, such as one command importing another, breaks a structure that puts shared code in shared modules. When code breaks a placement rule the project states, propose the move first; propose changing the rule only when no place fits, flagged `needs design decision` | The project states neither |
| Could two mechanisms for one concern be one? | Merging would add an abstraction that removes no existing duplication; or the two are supported alternatives the project offers side by side (an older way kept for compatibility, two sign-in kinds, two formats), which the removability question below keeps separable, so a merge that couples them is never proposed. Two internal mechanisms for one job stay mergeable |
| Is anything left from a superseded approach, or left unused by a removal: dead code, an unused parameter, unreachable branches or catches, stale comments or docs? Is a stored value written that nothing reads: a column, field or timestamp whose only use is a test of its presence (`IS NULL`, a truthiness check)? Its value is dead data, and the pieces that preserve or protect that value (a write-once filter, a first-value guard, the test that pins the first value) are dead code: propose removing them with it. A change to stored bytes nothing reads is not a change of output, and the bar's "option that changes no output" covers it | A named input or path reaches it; for a stored value, a named reader uses the value itself (a query, a display, a sort, an export), not only its presence |
| Does each touched document section still serve its document's reader? Judge the section as it stands at HEAD, whatever commit each sentence arrived in: one subject per section, each fact in the one document that owns its mechanism, a length and depth that match its sibling sections, and no sentence whose only reader is the review that asked for it. Code-level detail (a data structure, a log message name, a limit the reader cannot change, a step order) belongs in a code comment or the architecture section that owns the mechanism, never in a README or security document | The document is a reference the reader looks up entry by entry (a settings table, an option or error list) and the change adds its entry in the reference's own format |
| What is each mechanism the change adds for, in one sentence? If its failure simply stopped the program, the request or the run, which guards, retries, fallbacks and log lines would go with it? Propose the stop and list every piece it removes | Part of the work succeeds without the value or the result the mechanism supplies: a path that accepts a valid caller or completes a job (then the function that needs the value reads it, and its guards stay); refusing, denying or failing is not work going on. Or the failure would lose data, break security, give wrong output that nobody sees, publish, release or delete something that is hard to undo, or leave the user without the recovery the guard's own message gives; a log line that only names the failure is not such a recovery. This skip never covers a value fixed for the life of the process that nothing in the file succeeds without: that value is read once at start, a failed read that stops the start is the proposal, whatever a comment says a throw would cost, and this sentence outranks the guard row's skip |
| Is one value read, resolved or computed in two places: at start and again per call, or in two functions? Propose the one read, where the mechanism's consumers all see it | The two reads see different values by design, and the code says when |
| Is one distinction (a kind, a mode, a flag, a shape of record) tested in three or more functions? What does the check stand in for? Look first for a record type whose rows mean different things by kind (an app for one kind, a single sign-in for the other), or a type whose values do, and propose splitting the record or type, with the tests that go. The split is the proposal whenever it removes the kind tests: count the tests it removes and the functions that would read two records instead of one, and report both counts; "likely adds more code" without the counts is a guess, not a size. A record that means one thing is clearer at any line count, so the bar's line count never outranks the split | Every row or value of the type means one thing, documented or not, and each test selects behaviour that one meaning requires. A documented difference between the two meanings of one record type never meets this skip |
| When the change adds a second way of doing something beside an older one (two token paths, two sign-in kinds, two formats), what would removing either touch? Evidence: `git worktree add` a scratch copy under `/tmp` by absolute path, link the project's dependencies (`ln -s <repo>/node_modules <copy>/node_modules`), run the project's type checker once on the unchanged copy and stop if it fails, then delete one way and run it again; count the errors outside the removed way's files and its pass-through wiring, and report the count. A denied setup or a failing baseline is an incomplete experiment, never coupling evidence | The older way is removed in the same change. A count of zero is reported and proposes nothing; a count above zero proposes the move that confines the way, flagged `needs design decision` |
| Does each guard, check, catch and option earn its place? Weigh how often its case occurs and what failing there costs against what the piece costs on every run, whether or not its case occurs | Its case, the failure the piece handles and not the event during which it runs, is common in supported use; or failing there loses data, breaks security, gives wrong output that nobody sees, publishes, releases or deletes something that is hard to undo, or leaves the user without the recovery the guard's own message gives, and no other layer already enforces the case. This skip does not cover a piece that, on every run, throws away or repeats work an earlier run already did and could reuse (deletes a cache or index the run then rebuilds in full, recomputes every entry to catch a rare change), to cover a rare case: propose it, naming what failing there costs and what the piece costs on every run. Checking the input the run receives (validating each item, one lookup per call) is not such a piece, however large the input |
| Did the change leave a function harder to change next time? Read each function read procedure step 5 added to the inventory. Judge the function as code: did the change give it a second job, or leave it a sequence a reader cannot hold? When it did, propose moving the behaviour this change added into its own stage or helper, named for what it does | Every listed or read function still does one job a reader can hold, the added behaviour included: a rise in the number alone is never a finding. A lint the function passes through a disable directive is not a skip: the block is measured with directives ignored |

**Precedence between the mechanism question and the guard row:** a piece the mechanism
question (the first row) proposes to remove is not judged again by the guard row, and a
piece the guard row's skip keeps is never proposed by the first row, except under that
row's final sentence, which outranks the guard row's skip.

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
- For a distinction the third question found, a proposal that gives it a file, a type
  or a helper (a `kind` module, an exhaustive switch, a shared `isX` helper) keeps the
  fault: it means the cause was not asked for. So does a column, key or flag added so
  that both kinds pass one check (an owner column, a discriminator): the record still
  means two things, and every function that reads it still asks which. Propose the
  helper or the column only when the split is impossible, and say why it is. The
  duplication question's merges are not this case.
- A comment that merely describes or rationalises the current limit ("holds one value",
  "only the first caller", "a throw here would be a 500") does not clear the piece;
  judge the mechanism as if that comment were absent. A contract the docs or the
  signature state independently of the piece still counts as evidence.

**Pragmatic bar.** In a design pass this bar replaces "Report everything":

- Every finding states the lines removed or moved, the files touched, the tests
  affected and the risk.
- A proposal must leave the code or the document smaller or clearer now. A new
  abstraction must remove duplication that exists today. Removing dead code, an
  unused parameter or an option that changes no output always meets this bar,
  however small. A fix that takes the general form at the same size (a `Map` keyed by
  the thing cached in place of a single slot keyed by one value) meets it although it
  removes no lines, because it removes a limit the next caller would hit. Output is
  what something reads: a stored value nothing reads is not output, so a piece that
  preserves it changes no output. A split of a record or type that means two things
  meets the bar whenever it removes the kind tests, whatever its line count. A document proposal names the sentences it cuts, moves or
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
| A piece that protects against a case: a guard, check, catch, guard clause or option | `needs design decision`, even when it is also duplication, dead code, or code that existed before the change (say so in the proposal); this row wins over every row below |
| A move that confines one of two supported ways (the removability question) | `needs design decision` |
| A fix to the general form at the same size, or a move to the place a stated rule requires | `complex fix` |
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
