# Waiting without ScheduleWakeup

Read this in Codex, or in Claude Code when the `ScheduleWakeup` tool call itself returned an
error. Step 4 and "If ScheduleWakeup is not available" send you here before a wait.

## Codex

ScheduleWakeup is not a Codex tool. Stay in the active turn and use
`clock.sleep({ duration_ms: 50000 })` in repeated intervals until at least 180
seconds have elapsed since the last push. Send a concise commentary update
between waits so the user is not left without an update for more than 60
seconds. A sleep interrupted by new user input is steering, not a stop request;
respond and resume monitoring unless the user says to stop. Count the elapsed
time reported by each sleep, not its requested duration. Then re-run Step 2
in full. **Do not end the turn with a final response while the verdict is blocked**
— that stops the timed checks. A merge-ready or held verdict whose inbox delivery has
settled (Step 5) ends monitoring, so end the turn then. If `clock.sleep` is also unavailable, run Step 2
immediately and say that continuous monitoring cannot run in this session;
never claim a background check was scheduled.

## Claude Code, when ScheduleWakeup errors

If `ScheduleWakeup` genuinely errors in Claude Code (tool not found, permission denied):
- Run an **immediate re-check** (Step 2) right after pushing -- this catches fast bots.
- If no new comments yet, tell the user: *"Bot reviews typically take 2-5 minutes. Run
  `/loop /pr-monitor` for continuous monitoring, or say 'check' when you want me to
  look again."*
- When the user responds, re-run Step 2.
