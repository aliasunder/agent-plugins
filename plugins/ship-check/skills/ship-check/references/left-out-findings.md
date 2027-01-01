# Findings left out

Read this before you leave out the first finding, and again before the judge runs. The
sections it names are in the ship-check skill.

A left-out finding is one that this change does not act on: a right one that you leave, or one
that you call wrong. Fixing a right one is the default. A fresh reviewer (the judge) checks your
reason, or your evidence that the finding is wrong. The final report shows the user each point
that stays, with the reason and the judge's answer.

A run that only reports (`--comment`, `--report`, local on `main` or a detached HEAD, an
orchestrator whose own model is outside Anthropic and OpenAI) leaves nothing out, because it
hands every finding on. It keeps no list, starts no judge and omits the block.

## What counts as a reason

This holds for findings on the open change. A task-board card or an idea is still weighed by
its effort, and an audit finding keeps its own rules.

- **Two things NEVER count:** the number of files or places the fix touches, and a conflict
  with another branch or pull request.
- **Other effort counts only when all three hold,** and the reason names each: the effort is
  high, the consequence is low (no data loss, no vulnerability), and real use is very unlikely
  to reach the case.
- **"The plan says so", "it was like this before" and "an earlier review passed it" do not
  count by themselves.** Give the reason behind them.
- **That nobody, or hardly anyone, is harmed counts** when the reason says who would meet the
  case and what it would cost them. Upkeep of code or text for a case that nobody meets counts
  too.
- **A name that no longer says what the thing does is a naming finding, and a clear name is
  worth a rename,** so "it works" is no reason to keep it. Wording in a comment, a message or a
  document is not judged here: "Decide the prose proposals" in the skill decides it, by its reader.
- **A document sentence stays** when nobody can name its reader, the case they meet and what they
  would do differently because of it.
- **A project rule, or approved copy in the docs guide, counts** when the reason quotes it.

A right fix that is too large for this change goes to the user, with its counted sites and your
recommendation.

Wrong: "The script keeps its name: a rename touches eight places and gains nothing."
Right: renaming the script, because it now boots both images and its name says one.
Right: "No handling for a note over 512 MB: nobody is known to have one, and the write is
refused with nothing lost."

## The list

**Write the entry when you leave the point out,** into the session log through the `checkpoint`
skill (without it, into the session's own notes file), so that it survives a compaction. Give
each entry a number, the place, the finding in the reviewer's own words, what stays as it is,
your reason, and what you checked (`file:line`, or a command and its result). Entries come from
every review of this change: plan reviews, advisors, phases, delta, design, tool-definition and
docs reviews, and bots. Wording proposals with one shared reason share an entry.

| The finding | Where it goes |
| --- | --- |
| Right, or not decided, and nothing acts on it: logged, mentioned, declined, or put on a card by you | An entry |
| Wrong | An entry marked `wrong`, with your evidence |
| Turned down by the user, a standing instruction included | An entry marked `user`, with the user's quoted, dated words. NEVER mark a decision of your own this way |
| Waiting for the user or another session, or deferred by the user | `Deferred` only |
| Already done, by the commit or PR that you cite | Its reply or triage line only |
| Dismissed by the reviewer that found it | Its own report only. In an `--inline` run you are that reviewer, so your dismissals are entries |
| About security | NEVER on this list. It stays in the private record, and the user hears of it in chat only |

**NEVER tell a later reviewer that a point is decided, settled, declined or not to be raised.**
Pass on what was fixed, what waits for the user, and what the user decided, in quoted words.
Only the user's quoted words and a trim held for the docs review close a point for a reviewer.
What a reviewer does with the `Cuts:` list stands in its own skill.

- When a reviewer reports a listed point again, compare its evidence with the entry. New
  evidence reopens the entry, and it is unjudged when you leave the point out again. The same
  evidence leaves the entry as it is, with no second triage and no second judge.
- When a reviewer commits a change that you left out, decide that commit like any other. Once
  you keep it, the entry goes. When it goes against an entry marked `user`, take back only that
  change, in your own triage commit.

## The judge

| Run | When the judge reads the list |
| --- | --- |
| Default, `--inline`, `--fork` | At the start of "Pre-merge delta review", step 6. After its fixes, run steps 2 to 5 again before you go on |
| `pr-monitor` on its own | Before each merge-ready or held verdict, within the two runs. After its fixes, run that skill's Steps 3 and 4 again |
| Local on a branch, or a run without Phase 6 | After the fixes from the phases and the docs review, before the re-reviews, the security checkpoint and the push |

**Two runs at most for one PR.** Start the second when an entry came or was reopened after the
first: before a verdict, or before the push in a run without Phase 6. It also takes the entries
of a failed run. An entry that is unjudged after the second run stays `not judged`. Write each
run into the session log beside the list.

1. **Complete the list from the records first, never from memory.** Take the list,
   the judge's answers and the number of runs from the logs of earlier sessions on this PR.
   Then go through each review report's written triage, the plan's review record and the
   replies on the PR that say "Not changing this" or "This is intentional", and add each
   finding that the table above gives an entry. When this session cannot see an earlier review,
   name it on the block's `Not seen:` line.
2. **With no unjudged entry, skip steps 3 to 5.** An entry marked `user` needs no judge and
   never goes to one.
3. **Write two files in your scratch folder, with the unjudged entries only.** The findings file
   holds the number, the place, the reviewer's words and what stays. The reasons file holds the
   number, the mark `wrong` when the entry has it, the reason and what you checked. Do not say
   which ones you doubt.
4. **Dispatch one agent** as Execution says: the Ordinary review class's model and effort, and
   the agent type under "A dispatch with no role of its own". NEVER use one of this plugin's
   reviewers, which load their own method.

   ```
   Agent({
     subagent_type: "<the agent type that sets the resolved effort, such as task-effort-high>",
     model: "<resolved model>",
     effort: "<resolved effort>",
     description: "Left-out findings review — <resolved model> / <resolved effort>",
     prompt: "<the line that Execution puts at the start of every reviewer dispatch>\n\nReview the findings that a change leaves out. Report only: edit, commit, push and post nothing, and start no other agent.\nRepository root: <repository root>\nBase: <merge base, full SHA>\nHead: <HEAD, full SHA>\nFindings: <absolute path>\nReasons: <absolute path>\nProject rules: <the project's AGENTS.md or CLAUDE.md | none>\nDocs guide: <vault path, read with vault_read_note | none>\n\nFor each finding, in this order:\n1. Read it and open the code or text at its place, the whole function or section. Decide for yourself whether it is right and what the change would be. Do this for all findings before you open the reasons.\n2. Read its reason. Check each fact in it at the source.\n3. Answer with one of these:\n   - `holds`: the reason is true, and a maintainer who reads the code would accept it.\n   - `wrong reason`: the choice is right, but its reason is false, beside the point, or one that "What counts as a reason" below rules out (the files touched, a conflict with another branch, effort without its three parts named). Give the reason that holds.\n   - `fix`: no reason holds. Name who is better off with the change, how much it matters to them, and the change with its files and lines.\n\nWhat counts as a reason:\n<the bullets under "What counts as a reason" above, word for word>\n\nFor an entry marked `wrong` in the reasons file, the reason is the evidence that the finding is wrong. Answer `wrong finding` or `right after all`.\n\nReturn for each finding its number, the answer, the evidence as file:line or a command with its output, and one or two sentences. Then name each other thing in the files you opened that a maintainer would question and the list does not mention, at most three, each with who is harmed. None is a good answer."
   })
   ```

   When it returns, check that it edited nothing: `git status --porcelain` prints nothing and
   HEAD is the commit in the prompt. Otherwise stop, as "Verify the tree stays clean" says.
5. **Act on each answer. The decision stays yours.**
   - **`fix`:** make the change, or keep your choice with a reason on the merits that you have
     now checked at the code. The report then shows both views. Take the answer to
     `triage-finding` as new evidence when that skill logged the finding before. When another
     rule keeps the edit from you (untouched text, a design decision, handling for a case with
     no evidence, a fix too large for this change), put it to the user with the judge's answer.
     Commit with the trailer `Ship-Check: triage · <model-id>`.
   - **`right after all`:** decide it again as a right finding.
   - **`wrong reason`:** check the reason that the judge gives, then put it in the entry.
   - **A point that the list does not mention:** triage it like any other finding.
   - **A fix for a finding that the PR already answers with "Not changing this" or "This is
     intentional":** once the fix is pushed, post the corrected answer in the same place, as
     `pr-monitor` Step 3 words it.

**A failed run is sent once more, and that is still one run.** When it fails again, the verdict
goes on and the block says `Judge: failed (<error>)`. NEVER judge your own reasons in its place,
and NEVER write that a judge read an entry that none did.

## The report

Print this block in the final report, in the message that the user reads:

```
Left out: <A> stay, <B> fixed after the judge, <C> turned down by the user; <W> findings were wrong
Judge: <model / effort>, <N> reasons read at <short SHA>: <h> hold, <r> wrong reason (replaced), <f> fix, <w> wrong finding, <o> right after all
Not seen: <each earlier review whose record this session could not read>
- <what was asked, in plain words> — stays because <reason>. Checked: <file:line, or command and result>. Judge: <answer>
```

- **Lines:** one `Judge:` line for each run, whose five numbers add up to `<N>`, and one line for
  each of the A and C points. A point counts once. Name the B points in a few words after the
  list. Leave out `Not seen:` when every record was read.
- **`<answer>`:** `holds`; `wrong reason, replaced`; `fix, kept because <your checked reason>`;
  `right after all, kept because <your checked reason>`; `not judged`; or, for a C point, the
  user's words in place of reason and answer.
- **Wrong findings** are a count. Name one only when no judge read it. One that the judge called
  `right after all` is not among them: count it with the A or the B points.
- **When the list never had an entry,** the block is
  `Left out: none (<number> findings read in the records)`, with `Not seen:` when it applies.
- **NEVER post the block on the PR.** A bot's finding, in a thread or a review body, keeps its own
  answer there.
