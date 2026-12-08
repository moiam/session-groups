# P5: Hardening and submission

**Status:** 🔵 In progress (from 2026-12-08) · **Branch:** `phase/P5-submission`

## Goal
A plugin ready for Anthropic's directory review, submitted.

## Read first
[SPEC.md](../SPEC.md) §3, §6, §8 · [DECISIONS.md](../DECISIONS.md) D-10, Q-2, Q-5 · PLATFORM-FACTS F-17, F-19, F-21

## Tasks
1. [ ] Re-check the directory's current guidance at claude.ai/directory/manage; record as facts. 2026-12-08: the public docs re-read and recorded as F-98 to F-110 (PLATFORM-FACTS §2h). Still open: the Software Directory Policy and Terms (F-110; the fetch was refused by the session's permission mode) and the portal page itself (owner's login)
2. [x] Q-5: owner confirms the slug (immutable after publishing). Done 2026-12-08: `session-groups` (D-10 accepted)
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
Carried from P2, needed before task 9 (owner decisions):
- **Icon** (`ICON_MISSING`, F-40, F-109): a square PNG or JPEG, 512–2048 px, under 2 MB. The directory takes it only on the first save or submission, so it must be final before the owner first saves the plugin in the portal.
- **Plugin in a subfolder?** The plugin is the repo root, so `docs/`, `tests/`, `scripts/`, `CLAUDE.md`, `AGENTS.md`, `package.json` and `.npmrc` ship with it. New since P2: a package install with a registry config file such as `.npmrc` is held for a reviewer (F-102); ours sets no registry and the plugin installs nothing, so a hold is a risk, not a certainty. The repository and folder can't change after submission (F-104, F-34). A move would be a new decision.
- **Optional `plugin.json` fields the directory reads** (F-103): `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, `termsOfServiceUrl`. Not required by any page read; the owner may want `supportUrl` (GitHub issues) and `privacyPolicyUrl` (the README's privacy section).

## Notes for next session
—
