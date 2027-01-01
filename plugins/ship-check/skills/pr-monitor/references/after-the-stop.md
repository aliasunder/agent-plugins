# After the stop at merge-ready

Read this when an automatic message from the Agent Console says that a PR you announced has merged or
conflicts with main. The messages go to the PR's owner: the session that posted the merge-ready notice, or
a session that took the PR over by re-running `peer merge-ready` for the same commit.

## A merge after the stop

The message names the PR and its merge commit. Run `land-task`.

Without that message (no configured Console, or the notice's session has ended), the merge is cleaned up
when the user says the PR merged or when a later session's `land-task` finds it landed.

## A conflict after the stop

Another merge made the announced PR conflict with main. The message comes about two minutes after the
conflict shows. Settling a conflict of your own PR needs no new permission, so start when it arrives:

1. Look at the PR now: `gh pr view <number> --json mergeStateStatus,headRefOid`. Do nothing when it no
   longer reads `DIRTY`, or when its head is not the commit that the message names. While it reads
   `UNKNOWN`, look again after a minute, three times at most.
2. Run `pr-monitor` again from Step 2. Its section 2e withdraws the notice, takes main in and settles the
   conflict. Step 5 announces the PR again.

- **A PR in a stack:** withdraw the notice, then rebase the stack as the project's instructions say, in
  place of 2e's merge. NEVER merge main or another branch of the stack into it.
- **A PR on hold gets no such message.** Its hold says when to update it.
- Wrong: answering "noted, the maintainer can decide about the conflict" and ending the turn.
- Right: withdrawing the notice, taking main in, and ending the turn at the new merge-ready notice.
