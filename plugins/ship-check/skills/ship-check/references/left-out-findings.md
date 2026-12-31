# Findings left out

Read this before you leave out the first finding that is right, and again before the judge
runs. The sections it names are in the ship-check skill.

A left-out finding is right, and this change does not act on it. Fixing is the default. When
you leave one out, a fresh reviewer (the judge) checks your reason, and the user sees the
point, the reason and the judge's answer in the final report.

## What counts as a reason

This holds for findings on the open change. A task-board card or an idea is still weighed by
its effort.

- **The effort of the fix NEVER counts:** the number of files or lines, one more test, review,
  CI or live-test round, a conflict with another branch, a change that is otherwise finished.
- **"The plan says so", "it was like this before" and "an earlier review passed it" do not
  count by themselves.** Give the reason behind them.
- **That nobody, or hardly anyone, is harmed counts** when the entry says who would meet the
  case and what it would cost them. Upkeep of handling for a case that nobody meets counts too.
- **A name, comment, message or document that says something untrue misleads each of its
  readers,** so "it works" is no reason to leave it.
- **A right fix that is too large for this change goes to the user,** with its counted sites
  and your recommendation. Its size decides who decides, never whether it is right.

Wrong: "The script keeps its name: a rename touches eight places and gains nothing."
Right: renaming the script, because it now boots both images and its name says one.
Right: "No handling for a note over 512 MB: nobody is known to have one, and the write is
refused with nothing lost."

## The list

**Write the entry when you leave the point out,** into the session log through the `checkpoint`
skill (without it, into the session's own notes file), so that it survives a compaction. Give
each entry a number, the place, the finding in the reviewer's own words, what stays as it is,
and your reason. Entries come from every review of this change: plan reviews, advisors, phases,
delta, design, tool-definition and docs reviews, and bots. Wording proposals with one shared
reason share an entry. What a reviewer dismissed itself stays in its report.

| The finding | Where it goes |
| --- | --- |
| Right, and left as it is, also when you put it on a card yourself | An entry |
| Wrong | An entry marked `wrong`, with your evidence, so that a new label is no way out. A bot's thread gets its answer as before |
| Decided by the user, a standing instruction included | An entry with the user's quoted, dated words. The judge does not read it. NEVER write one for a decision of your own |
| Waiting for the user | `Deferred`, until the user answers |
| About security | NEVER on this list. It stays in the private record, and the user hears of it in chat only |

**NEVER tell a later reviewer that a point is decided, settled, declined or not to be raised.**
Pass on what was fixed and what waits for the user. Only these close a point for a reviewer: the
`Cuts:` list, a `Decided:` entry with the user's quoted words, and a trim held for the docs review.

- When a reviewer reports a listed point again, compare its evidence with the entry. New
  evidence reopens the entry; the same evidence leaves it, with no second triage and no second
  judge.
- When a reviewer commits the change that you left out, the commit stands and the entry goes.

## The judge

| Run | When the judge reads the list |
| --- | --- |
| Default, `--inline`, `--fork` | "Pre-merge delta review", before step 6, and once more after step 6 when that step added entries |
| `pr-monitor` on its own | Before the first merge-ready or held verdict |
| Local on a branch | After the docs review's fixes, before the summary |
| `--comment`, `--report`, local on `main` or a detached HEAD, an orchestrator whose own model is outside Anthropic and OpenAI | Never: such a run leaves nothing out, it reports each finding |

1. **Complete the list from the records first, never from memory.** Go through each review
   report's written triage, the plan's review record and the "Not changing this" replies on the
   PR, and add each finding that nothing acted on. When this session cannot see an earlier
   review, name it on the block's `Not seen:` line.
2. **With no entry to judge, skip steps 3 to 5.**
3. **Write two files in your scratch folder:** the findings (number, place, the reviewer's
   words, what stays) and the reasons (number, reason). Leave out which ones you doubt.
4. **Dispatch one agent** with the Ordinary review class's model and effort (Execution). NEVER
   use one of this plugin's reviewers, which load their own method.
   - **Claude Code:** an agent type that sets the effort, such as `task-effort-high`; with none
     installed, `general-purpose` with an explicit `effort`.
   - **Codex:** `spawn_agent` with `fork_turns: "none"` and explicit `model` and `reasoning_effort`.
   - **OpenCode:** `subagent` with a general agent, `model: "<provider/model#variant>"` and `background: false`.

   ```
   description: "Left-out findings review — <resolved model> / <resolved effort>"
   prompt: "Review the findings that a change leaves out. Report only: edit, commit, push and post nothing, and start no other agent.\nRepository root: <repository root>\nBase: <merge base, full SHA>\nHead: <HEAD, full SHA>\nFindings: <absolute path>\nReasons: <absolute path>\nProject rules: <the project's AGENTS.md or CLAUDE.md | none>\nDocs guide: <path | none>\n\nFor each finding, in this order:\n1. Read it and open the code or text at its place, the whole function or section. Decide for yourself whether it is right and what the change would be. Do this for all findings before you open the reasons.\n2. Read its reason. Check each fact in it at the source.\n3. Answer with one of these:\n   - `holds`: the reason is true, and a maintainer who reads the code would accept it.\n   - `wrong reason`: the choice is right, but its reason is false, beside the point or only about effort. Give the reason that holds.\n   - `fix`: no reason holds. Name who is better off with the change, how much it matters to them, and the change with its files and lines.\n\nWhat counts as a reason:\n- Effort never counts: the number of files or lines, one more test, review or CI round, a conflict with another branch, a change that is otherwise finished.\n- 'The plan says so', 'it was like this before' and 'an earlier review passed it' do not count by themselves.\n- That nobody, or hardly anyone, is harmed counts when the reason says who would meet the case and what it would cost them. Upkeep of code or text for a case that nobody meets counts too.\n- A name, comment, message or document that says something untrue misleads each of its readers, so 'it works' is no reason to leave it.\n- A project rule or approved copy in the docs guide counts when you find it there.\n\nFor a finding marked `wrong`, the reason is the evidence that it is wrong. Answer `wrong finding` or `right after all`.\n\nReturn for each finding its number, the answer, the evidence as file:line or a command with its output, and one or two sentences."
   ```
5. **Act on each answer. The decision stays yours.**
   - **`fix`:** make the change, or keep your choice with a reason on the merits that you have
     now checked at the code. The report then shows both views. Take the answer to
     `triage-finding` as new evidence when that skill logged the finding before. Commit with
     the trailer `Ship-Check: triage · <model-id>`; the commit enters the next delta review.
   - **`wrong reason`:** check the reason that the judge gives, then put it in the entry.
   - **`right after all`:** decide it again as a right finding: fix it, or give a reason.
   - **`holds` or `wrong finding`:** nothing to do.

**At most two runs per PR.** List an entry added after the second one as `not judged`. Send a
failed run once more; when that fails too, the verdict goes on and the block says
`Judge: failed (<error>)`. NEVER judge your own reasons in its place, and NEVER write that a
judge read an entry that none did.

## The report

Print this block in the final report, in the message that the user reads:

```
Left out: N points — A stay, B fixed after the judge, C decided by the user
Judge: <model / effort>, N reasons read at <short SHA>: H hold, W wrong reason (replaced), F fix; K findings called wrong, L of them right after all
Not seen: <each earlier review whose record this session could not read>   (only when there is one)
- <what was asked, in plain words> — stays because <reason>. Checked: <file:line, or command and result>. Judge: <holds | wrong reason, replaced | fix, kept because …| not judged>
```

- Print one line for each point that stays, the user's own decisions included, and name each
  point fixed after the judge in a few words.
- With nothing left out, the block is `Left out: none (<number> findings read in the records)`.
- NEVER post the block or its reasons on the PR. A bot's thread keeps its own answer.
