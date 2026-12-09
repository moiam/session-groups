# P5: Hardening and submission

**Status:** 🔵 In progress (from 2026-12-08) · **Branch:** `phase/P5-submission`

## Goal
A plugin ready for Anthropic's directory review, submitted.

## Read first
[SPEC.md](../SPEC.md) §3, §6, §8 · [DECISIONS.md](../DECISIONS.md) D-10, Q-2, Q-5 · PLATFORM-FACTS F-17, F-19, F-21

## Tasks
1. [x] Re-check the directory's current guidance at claude.ai/directory/manage; record as facts. 2026-12-08: the public docs re-read and recorded as F-98 to F-110 (PLATFORM-FACTS §2h). Still open: the Software Directory Policy and Terms (F-110; the fetch was refused by the session's permission mode) and the portal page itself (owner's login). Done 2026-12-09: the owner pasted the Policy (F-112 to F-114) and the Terms (F-119). The portal page itself is seen by the owner at task 9
2. [x] Q-5: owner confirms the slug (immutable after publishing). Done 2026-12-08: `session-groups` (D-10 accepted)
3. [x] README: what it does, install, usage with screenshots, privacy (SPEC §6), limits (terminal only; titles become fixed once labeled; past sessions labeled on next use; Enter resumes only current-project sessions), uninstall and data removal, AI-assistance note (AUTHORS.md). Done 2026-12-08 in `plugin/README.md`, with the limits taken from SPEC rather than this list (its title items predate D-33), plus troubleshooting, three use cases and support (Policy 3.B, 3.C, 3.E, F-114), and the five screenshots. `plugin.json` gained `documentationUrl`, `supportUrl`, `privacyPolicyUrl` (F-103). The root `README.md` is now the repo's page and points to it. Two follow-ups: the README's install line names the directory but not the exact command (unknown until the listing exists, F-109); and it sends security reports to GitHub's private vulnerability reporting, **which is off in the repo**: the owner must turn it on before task 9
4. [x] CHANGELOG `0.1.0`; version bump in `plugin.json`. Done 2026-12-08: *Unreleased* became `[0.1.0]` (dated 2026-12-09, the tag's day) with a user-facing summary on top; `plugin.json` `0.1.0`. If the tag (task 8) lands on a later day, change the date to match. From now on, raise `version` with every release (F-36)
5. [x] Full sensor run + deliberate-break check for any sensor that never failed (HARNESS §4). Done 2026-12-09 on the `plugin/` layout (D-46): `sh scripts/sensors.sh` passes; each of these was broken once, failed, and was restored (repo clean after): S-1 validate (invalid manifest), S-1 type check (a type error), S-2, S-3 (custom title no longer wins), S-5 tests (a user record as title), S-6 (untitled fallback lost), the test counter (an S-6 test renamed), S-7 (cursor glyph), S-8 (60 ms per view), S5-1, S5-2, S5-3, S4-2, S4-5 (home path), the pre-commit hook (unstaged change). S4-1, S4-3, S4-4, S4-6, S4-7, S4-8 and S5-4 were broken on 2026-12-08 after the move. CI mode (`CI=true`, no API types) checked locally: S-2 skipped, S-1 caught a type error
6. [x] Silent-sensor review: list sensors that never fired and confirm they can. Done 2026-12-09. **Only CI never failed for real** (9 GitHub runs, all green, none since D-46). Its script fires in CI mode locally (task 5); the workflow itself is confirmed once the branch is pushed: its first run on `plugin/` must be green, and the owner may approve one throwaway branch with a planted error to watch it go red. Every other sensor has failed for real at least once (S-4 caught an email in F-105 and S4-7 a generated `tsconfig.json` in P5; S-9 found issues in P2 and P4; S-10 the owner's P4 findings) or on purpose (task 5)
7. [x] `claude plugin validate .` clean; `claude plugin details` reviewed (component inventory, token cost). Done 2026-12-09 (F-117): `claude plugin validate --profile directory --strict plugin` passes with no warning on a fresh clone; `details`: no skills, agents, classic hooks or servers, ~0 always-on tokens
8. [x] Signed tag via `claude plugin tag` (named `session-groups--v0.1.0`, F-118). Done 2026-12-09 (D-48): `phase/P5-submission` pushed, CI green on it (`886083f`), merged into `main` as `909eab0` (signed), CI green on `main`, tag `session-groups--v0.1.0` on `909eab0`, signed with `git tag -s` because the tool's tag was unsigned (F-120), pushed; GitHub verifies it
9. [ ] Owner submits at claude.ai/directory/manage
10. [ ] Log review feedback in the audit trail; fixes go through the normal workflow

## Sensors
All; S-9 against the whole repo; S-10 final walkthrough.

## Exit criteria
- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## Parked
Carried from P2, needed before task 9 (owner decisions):
- **Icon** (`ICON_MISSING`, F-40, F-109): a square PNG or JPEG, 512–2048 px, under 2 MB. The directory takes it only on the first save or submission, so it must be final before the owner first saves the plugin in the portal. **The owner will choose the image** (2026-12-08); then it goes to `plugin/.claude-plugin/icon.png` (or `icon` in `plugin.json`) and S-1 must show no `ICON_MISSING`.
- ~~**Plugin in a subfolder?**~~ Decided 2026-12-08: yes, `plugin/` (D-46); done on this branch. Submit with plugin path `plugin`.
- **`plugin.json` fields the directory reads** (F-103): `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, `termsOfServiceUrl`. The Policy asks for a privacy policy link and verified support channels (F-114, 3.A, 3.B), so `supportUrl` (GitHub issues) and `privacyPolicyUrl` (the README's privacy section) are now expected, not optional. Add them with task 3.
- **Policy 3.C to 3.E for the README (task 3):** how it works, its purpose, troubleshooting, at least three worked use cases, and sample data for the reviewer to try it (a synthetic demo setup, F-114).
- ~~**Q-7: Policy 1.G and reading session files**~~ Answered 2026-12-08: submit as is, disclosed in the README (DECISIONS Q-7).
- **Screenshots done (2026-12-08), for task 3:** five PNGs in `plugin/screenshots/` (`commands`, `list`, `search`, `actions-bar`, `group-picker`), taken from a real Claude Code 2.1.339 session in a sandbox with synthetic data only (F-115): fake HOME `/private/tmp/sg-demo/home`, projects `~/projects/api|web|mobile|infra|docs`, invented titles, a dummy API key, no account shown. The tooling (sandbox builder, terminal driver, Playwright + xterm.js renderer) lives outside the repo in `~/Documents/session-groups-demo/`, with its own README for re-running it. Unverified: whether the directory's listing shows README images given by relative path.
- **Proposal for the owner (a new decision, partly superseding D-35):** bring that demo tooling into the repo as `demo/`, outside `plugin/`, with its own `package.json` (Playwright, xterm.js), and the dummy key made at run time, not committed (S4-5 would refuse one). It doubles as the reviewer's sample data that Policy 3.D asks for (F-114). Until the owner decides, it stays outside.

## Notes for next session

**State (2026-12-08, first P5 session).** Branch `phase/P5-submission`, not pushed. Commits: `d56ebf1` (task 1, facts F-98 to F-110), `b7becd4` (task 2, slug confirmed), `34a4f48` (plugin moved to `plugin/`, D-46), plus the session-close commit. All sensors pass; S-1's only warning is `ICON_MISSING`.

**Waiting on the owner:**
1. **The Software Directory Policy and Terms**: the owner will paste both (support.claude.com articles 13145358 and 13145338). Record what matters as facts replacing F-110, check the plugin against them, then tick task 1. The portal page itself (claude.ai/directory/manage) still needs the owner's eyes once, before task 9.
2. **The icon**: the owner chooses the image. Put it at `plugin/.claude-plugin/icon.png`, check it is square, PNG or JPEG, 512–2048 px, under 2 MB (F-40), and that S-1 no longer warns.
3. **Screenshots** for the README (task 3): taken by the owner in a real session; store them inside `plugin/` (images are allowed, F-28) and show them with Markdown image syntax (F-102).

**Next step:** task 3, the README in `plugin/README.md` (now a draft that passes the 40-word minimum). The root `README.md` stays the repo's page and needs its "design phase (P0)" status and `/resume`-label lines fixed (parked since P2). Careful: task 3's limits list predates D-33. "Titles become fixed once labeled" and "past sessions labeled on next use" no longer apply, because the plugin never changes titles. Take the limits from SPEC instead: terminal only, Enter resumes only this project's chats, the list's prompt-box reading (C-11), and "may take Enter" (F-94). Add the install line `validate` asks for (F-109) once the marketplace name is known from the portal.

**Surprises worth remembering:** the directory docs moved (F-98) and now block `.DS_Store` and friends (F-99). The pre-commit hook checks the files on disk, so a partial commit needs `git stash --keep-index --include-untracked`. The API types (`plugin/.claude-plugin/types/`) ignore themselves and are not stashed, so in a stashed state that restores the old layout, the sensors can't find them.
