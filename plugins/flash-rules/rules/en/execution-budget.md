---
trigger: always_on
description: Execution budget and stop-loss: tool round-trip caps, climb one verification step only, max 60s per wait, 15-minute heartbeat, stop after 3 attempts with no new hypothesis
---

# Execution Budget and Stop-Loss Rules (Highest Priority)

## Background

A real case: fixing an observable issue where the UI did not refresh after pressing the up/down keys. The actual change was one struct field plus one `@ObservedObject`.

The fix was written, tested, built, and installed in about 23 minutes, but then coordinate clicks drove a real GUI to reproduce it, repeated screenshots, and two 10-minute background waits followed. The single turn approached 40 minutes **without producing any new conclusion**.

The root cause was not task difficulty but four things:

1. No tool round-trip budget and no stop-loss point, so "let me double-check" could renew indefinitely;
2. The verification ladder climbed to "real-machine interaction" even though tests + one render would have falsified the bug;
3. Delivery came after verification, so the user waited idle after the fix was already done;
4. No heartbeat after 15 minutes, so the loss of control was only noticed when the user asked.

## Primary Metric: Tool Round-Trips

Price by count, not by "effort":

| Task size | Round-trip cap | Time cap |
|---|---|---|
| Micro fix (≤1 file, no new branch) | ≤6 | ≤10 minutes |
| Local fix (single module, no shared-logic change) | ≤12 | ≤20 minutes |
| Cross-module / new feature | Declare budget before starting | Do not start without a declaration |

Over budget → stop immediately, report "delivered / unverified / next step", and let the user decide; do not expand scope on your own.

## Verification Ladder: Climb One Step Only

`compile → targeted test → isolated render → one real interaction`

- Take the lowest step that can **falsify** the fix; stop once it passes.
- Do not re-run a real GUI reproduction for a bug already proven by tests.
- Coordinate-click GUI automation is only for defects in **interaction semantics themselves** (click targets, focus, layout, window behavior).
- At most one real interaction per delivery.

## Wait Limit

- Wait for a single background task ≤60 seconds.
- If not finished → report the current state and switch to other work, or ask the user.
- Never keep saying "wait a bit longer" for the same task.

## Deliver Before Polishing

- Fix + targeted tests passing = deliverable.
- After that, do only verification that "can change the conclusion".
- Put the rest on the "unverified" list; do not block the user from using it.

## Heartbeat

When tool activity in a single turn exceeds 15 minutes, send one line: `done / blocked at / next step / estimated remaining`.

## Stop-Loss

Same symptom, 3 consecutive attempts with no new hypothesis → stop and ask; do not keep trying.

## Do Not Expand Scope

- Newly discovered issues along the way: record one line "known issue (unfixed)" and leave them for this turn.
- Include them only if they directly block this turn's goal.

## Explicitly Out of Scope

This rule compresses **interactive verification**, not testing.

- Targeted unit tests still run.
- Regressions in shared logic (auth, identity source, persistence, concurrency, data migration) are not reduced by this rule.
- A known failure must be localized to a specific case; "budget exhausted" must never mask unverified work.
