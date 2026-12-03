# P0: Foundations and harness

**Status:** ✅ Closed 2026-12-03 · **Branch:** `main` (initial commit `71e1252`)

## Goal
Write down everything learned in the design session so any future chat can continue with full precision, and set up the harness, authorship and audit practices.

## Read first
[CLAUDE.md](../../CLAUDE.md) · [WORKFLOW.md](../WORKFLOW.md) · [DECISIONS.md](../DECISIONS.md)

## Tasks
- [x] Create the local git repository
- [x] SPEC.md with numbered rules
- [x] WORKFLOW.md, HARNESS.md, PLATFORM-FACTS.md, DECISIONS.md
- [x] Phase briefs P0–P5
- [x] CLAUDE.md / AGENTS.md entry point
- [x] AUTHORS.md, LICENSE, CHANGELOG, commit template, PR template
- [x] Audit process and entry A-001
- [x] Owner: review the documents, answer Q-1 and Q-3
- [x] Owner: sign off A-001

## Out of scope
Any plugin code, including `plugin.json`.

## Guides
D-13, D-17, D-18, D-19.

## Sensors
S-10 (owner review of the documents).

## Exit criteria
- [x] Owner approves SPEC, WORKFLOW and HARNESS (A-001 `Sign-off: Approved`)
- [x] Q-1 answered: public `moiam/session-groups`, initial commit pushed
- [x] Q-3 answered: `moiam`

## Parked
—

## Notes for next session
P0 is closed. Repo is public at `moiam/session-groups`; A-001 approved; author name is `moiam`. **Next: P1 spike** ([P1-spike.md](P1-spike.md)). Before P2, the owner sets up commit signing (Q-4).
