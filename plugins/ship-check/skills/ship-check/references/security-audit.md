# Security audit: pin, dispatch and triage

Read this when `SKILL.md`'s "Security audit (conditional)" selects a profile. Profile
selection and "Modes and readiness" stay in that skill, and every section this file names is in
that skill unless it names this file.

## Pin, dispatch and triage

1. Record full `REVIEW_BASE` and `HEAD` SHAs and inspect `git status --porcelain`.
   Relevant uncommitted source cannot be covered by committed HEAD. Mark the audit
   `blocked` with the paths and next action (pin those changes in a commit); NEVER
   commit automatically in comment/report mode or imply HEAD covers dirty files.
2. Read the bundled security-audit skill's Dispatcher guidance and steps 2-3.
   Use this review's pinned HEAD instead of its standalone default branch.
   Create one clean detached checkout and one scratch directory PER auditor (one
   per selected profile, plus each second auditor the guidance names), verifying
   each SHA and clean status before dispatch. Separate
   checkouts isolate dependency installs as well as probes. Collect known
   advisories/cards once per run and record lookup failures with their error text.
3. Dispatch one fresh `ship-check:security-auditor` per selected profile
   (`ship-check--security-auditor` in OpenCode), plus any second auditor, through
   the route the Dispatcher guidance resolves, with every field from the bundled
   dispatch template. Set `Review base:` to REVIEW_BASE and `Selected surface:` to
   the complete paths/dependencies. With one profile, `Other auditor's scope:` says
   `no parallel auditor; unaudited: <other profile and surfaces>`.
4. Merge and spot-check reports as security-audit step 5 says. Triage privately
   before fixing, following Inter-phase triage within this run's permitted
   operations. The auditor always reports only. Before Push the fixes, the
   orchestrator applies permitted fixes and commits without pushing; monitoring
   routes fixes through pr-monitor's commit/push and follow-up steps. Comment/report runs keep recommendations
   private and apply nothing. Missing roles, unfinished results or material
   "Could not check" scope block coverage; name the missing check and next action.
5. Keep each profile's audit SHA, review base, examined paths/dependencies and
   report separately from the general reviewed SHA. Security fixes invalidate
   affected evidence: apply every triaged fix from a round and commit, then run
   ONE re-audit of the affected profiles at the new head, and run the readiness
   check ("Modes and readiness" in `SKILL.md`) before an unqualified verdict. Newly reported findings never
   invalidate coverage; fixes do. A finding the auditor marks as the uncovered
   half of a known card stays in the ranked table and goes through triage like
   any other; triage records it on that card.
   Stop owned processes and use security-audit step 8 for EACH checkout. Retain
   only needed probe evidence, naming its paths in the private record.
6. **Stop after two one-mechanism rounds.** When two consecutive audit rounds
   return only new edge cases of one mechanism (findings whose `Where:` lines
   fall in the same function at the audit SHA and whose `Fix:` lines or fix
   diffs touch the same guard), the next step is the cap, not another round.
   Offer it to the user; under a delegated run, decide it with the model guide's
   advisor and log the consult. Taking the cap means: commit this round's fixes;
   run one covering re-audit of the affected profiles whose dispatch names the
   class card in `Known cards:`; card the class with what a bounded fix would
   need; start no further audit round for that mechanism. Coverage then reads
   `capped` ("Modes and readiness" in `SKILL.md`). A later fix inside the carded class records its SHA in that
   state and starts no round; a fix outside the class re-audits its affected
   profile as the readiness rule in "Modes and readiness" (`SKILL.md`) says.
