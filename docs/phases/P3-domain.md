# P3: Domain (sessions, rules, store)

**Status:** 🔵 In progress (started 2026-12-07) · **Branch:** `phase/P3-domain`

## Goal
All logic without UI: read session metadata safely, match sessions to groups, store settings. Fully tested.

## Read first
[SPEC.md](../SPEC.md) §4.1–4.4, §4.6, §7 · [HARNESS.md](../HARNESS.md) §2–3 · PLATFORM-FACTS F-1, F-2, F-24 and P1 results for U-4, U-7

## Tasks
1. [x] Synthetic sample sessions in `tests/fixtures/`: every R-SES-2 field, every fallback, unknown record types, malformed lines, sidechain sessions, large files. **Every message record holds the sentinel text `SENTINEL-CONTENT-MUST-NOT-LEAK`.** Done 2026-12-07: samples are TypeScript that builds the JSONL (a test can import only code, F-82) and a fake folder answers the plugin's `$.fs` in tests (F-81); 13 scenarios with their expected results, every record type of F-80, noise the reader must ignore (subagent folders F-83, non-`.jsonl`, links, a folder named `.jsonl`). `tests/fixtures.test.ts` checks the samples themselves; deliberate break (a record without the sentinel) caught
2. [ ] `hooks/sessions/`: metadata reader (R-SES-1 to R-SES-5, R-PERF-3)
3. [ ] S-5 privacy test: the sentinel never appears in any output, stored value or log
4. [ ] S-6 format-drift test over the fixtures
5. [ ] `hooks/rules/`: pure matching (R-RULE-1 to R-RULE-8, manual assignments first). One test per rule ID, named after it.
6. [ ] `hooks/store/`: groups, rules, manual assignments and the way-back pointer in `$.store` (SPEC §5; R-GRP-1 to R-GRP-4, R-RULE-8, R-PNL-11). Collapse state is never stored (R-PNL-5, D-37). `$.store` holds untyped JSON (F-79): the stored shapes are typed in `types/index.d.ts` and checked on every read, so a damaged or older store can't break the plugin
7. [ ] `hooks/commands/`: `/groups` subcommand parsing and validation (§4.6, R-CMD-1); text output only, no panel yet
8. [ ] Owner walkthrough: create groups and rules with commands in a real session

## Out of scope
The list (P4).

## Guides
SPEC rule IDs; state contract.

## Sensors
S-1 to S-6; S-9.

## Exit criteria
- [ ] Every R-SES, R-RULE, R-GRP, R-CMD rule has a passing test named after it
- [ ] S-5 and S-6 pass
- [ ] Owner walkthrough done; audit entry signed off

## Parked
—

## Notes for next session
—
