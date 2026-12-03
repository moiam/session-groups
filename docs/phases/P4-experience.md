# P4: Experience (panel and labels)

**Status:** ⚪ Not started · **Branch:** `phase/P4-experience`

## Goal
What the user sees: the `/groups` panel with headers, collapse and Enter-to-resume, and group labels in session titles.

## Read first
[SPEC.md](../SPEC.md) §4.5, §4.7, §7 · PLATFORM-FACTS F-6 to F-15, F-23 and P1 results for U-1 to U-9

## Tasks
1. [ ] `hooks/ui/`: pane (R-PNL-1 to R-PNL-10), terminal surface
2. [ ] Enter-to-resume (R-PNL-6), other-project rows (R-PNL-7), busy state (R-PNL-8)
3. [ ] `hooks/labels/`: label logic (R-LBL-1 to R-LBL-8) as pure functions + `classic.SessionStart` / `classic.UserPromptSubmit` wiring
4. [ ] `label_titles` setting (R-LBL-7)
5. [ ] S-7 approved-output tests: panel snapshots with collapsed, expanded, empty, search, ↗ rows. **Owner reviews and approves each snapshot.**
6. [ ] S-8 performance: label hook p95 over 50 runs; panel open time with 1,000 synthetic sessions
7. [ ] Owner walkthrough in a real session: panel, resume, labels in `/resume`, search in `/resume`

## Out of scope
README polish, submission.

## Sensors
S-1 to S-8; S-9; S-10.

## Exit criteria
- [ ] Every R-PNL and R-LBL rule has a passing test
- [ ] Snapshots approved by owner
- [ ] R-PERF-1 and R-PERF-2 met
- [ ] Owner walkthrough done; audit entry signed off

## Parked
—

## Notes for next session
—
