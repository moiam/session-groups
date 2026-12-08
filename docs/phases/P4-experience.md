# P4: Experience (the grouped list)

**Status:** 🔵 In progress (started 2026-12-08) · **Branch:** `phase/P4-experience`

## Goal
What the user sees: the `/groups` list in the band above the prompt, keyboard-driven from the moment it opens, with headers, collapse, search in the prompt box, Enter-to-resume and a way back. No session titles are changed (D-33).

## Read first
[SPEC.md](../SPEC.md) §4.2 (R-RULE-8), §4.3, §4.5 to §4.7, §7 · PLATFORM-FACTS F-12, F-45 to F-68 · DECISIONS D-20 to D-33 · P1 notes in [P1-spike.md](P1-spike.md)

## Tasks
1. [ ] `hooks/ui/`: the list in `AbovePrompt` driven by `ui.key` on `Prompt` (R-PNL-1 to R-PNL-5), terminal surface; colors and contrast (R-CLR-1 to R-CLR-3)
2. [ ] Enter-to-resume (R-PNL-6), other-project rows (R-PNL-7), busy state (R-PNL-8)
3. [ ] Search in the prompt box: `prompt.edit` / `prompt.change` mirroring, painted draft, framed search field (R-PNL-9)
4. [ ] Way back: notice, back row, `/groups back` (R-PNL-11)
5. [ ] Manual assignment: `/groups add`, `/groups unassign` (R-RULE-8); design and owner-test a key to assign from inside the list
6. [ ] `marker_style` setting (R-SET-1)
7. [ ] S-7 approved-output tests: list snapshots with collapsed, expanded, empty, search, no results, ↗ rows, back row. **Owner reviews and approves each snapshot.**
8. [ ] S-8 performance: prompt-key p95 over 50 runs; list open time with 1,000 synthetic sessions
9. [ ] Owner walkthrough in a real session: open, move, search, resume, back, assign

## Out of scope
README polish, submission.

## Sensors
S-1 to S-8; S-9; S-10.

## Exit criteria
- [ ] Every R-PNL, R-CLR, R-SET rule and R-RULE-8 has a passing test
- [ ] Snapshots approved by owner
- [ ] R-PERF-1 and R-PERF-2 met
- [ ] Owner walkthrough done; audit entry signed off

## Parked
—

## Notes for next session
—
