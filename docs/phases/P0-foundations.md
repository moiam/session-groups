# P0: Foundations and harness

**Status:** 🟡 Awaiting owner sign-off · **Branch:** `main` (initial commit)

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
- [ ] Owner: review the documents, answer Q-1 and Q-3
- [ ] Owner: sign off A-001

## Out of scope
Any plugin code, including `plugin.json`.

## Guides
D-13, D-17, D-18, D-19.

## Sensors
S-10 (owner review of the documents).

## Exit criteria
- [ ] Owner approves SPEC, WORKFLOW and HARNESS (A-001 `Sign-off: Approved`)
- [x] Q-1 answered: public `moiam/session-groups`, initial commit pushed
- [ ] Q-3 answered (name in LICENSE/AUTHORS)

## Parked
—

## Notes for next session
Initial commit made with the owner's git identity and pushed to the public repo `moiam/session-groups` at the owner's request. Still waiting for: owner sign-off of A-001 and Q-3 (legal name for LICENSE/AUTHORS; `moiam` is a placeholder). Next phase: P1 spike.
