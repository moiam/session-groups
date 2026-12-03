# P5: Hardening and submission

**Status:** ⚪ Not started · **Branch:** `phase/P5-submission`

## Goal
A plugin ready for Anthropic's directory review, submitted.

## Read first
[SPEC.md](../SPEC.md) §3, §6, §8 · [DECISIONS.md](../DECISIONS.md) D-10, Q-2, Q-5 · PLATFORM-FACTS F-17, F-19, F-21

## Tasks
1. [ ] Re-check the directory's current guidance at claude.ai/directory/manage; record as facts
2. [ ] Q-5: owner confirms the slug (immutable after publishing)
3. [ ] README: what it does, install, usage with screenshots, privacy (SPEC §6), limits (terminal only; titles become fixed once labeled; past sessions labeled on next use; Enter resumes only current-project sessions), uninstall and data removal, AI-assistance note (AUTHORS.md)
4. [ ] CHANGELOG `0.1.0`; version bump in `plugin.json`
5. [ ] Full sensor run + deliberate-break check for any sensor that never failed (HARNESS §4)
6. [ ] Silent-sensor review: list sensors that never fired and confirm they can
7. [ ] `claude plugin validate .` clean; `claude plugin details` reviewed (component inventory, token cost)
8. [ ] Signed tag via `claude plugin tag`
9. [ ] Owner submits at claude.ai/directory/manage
10. [ ] Log review feedback in the audit trail; fixes go through the normal workflow

## Sensors
All; S-9 against the whole repo; S-10 final walkthrough.

## Exit criteria
- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## Parked
—

## Notes for next session
—
