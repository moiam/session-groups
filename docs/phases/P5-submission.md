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
- ~~**Icon** (`ICON_MISSING`, F-40, F-109)~~ Done: `plugin/.claude-plugin/icon.png` (1024 × 1024 PNG, D-47), in the repo; S-1 shows no `ICON_MISSING`. Recorded in A-008.
- ~~**Plugin in a subfolder?**~~ Decided 2026-12-08: yes, `plugin/` (D-46); done on this branch. Submit with plugin path `plugin`.
- **`plugin.json` fields the directory reads** (F-103): `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, `termsOfServiceUrl`. The Policy asks for a privacy policy link and verified support channels (F-114, 3.A, 3.B), so `supportUrl` (GitHub issues) and `privacyPolicyUrl` (the README's privacy section) are now expected, not optional. Add them with task 3.
- **Policy 3.C to 3.E for the README (task 3):** how it works, its purpose, troubleshooting, at least three worked use cases, and sample data for the reviewer to try it (a synthetic demo setup, F-114).
- ~~**Q-7: Policy 1.G and reading session files**~~ Answered 2026-12-08: submit as is, disclosed in the README (DECISIONS Q-7).
- **Screenshots done (2026-12-08), for task 3:** five PNGs in `plugin/screenshots/` (`commands`, `list`, `search`, `actions-bar`, `group-picker`), taken from a real Claude Code 2.1.339 session in a sandbox with synthetic data only (F-115): fake HOME `/private/tmp/sg-demo/home`, projects `~/projects/api|web|mobile|infra|docs`, invented titles, a dummy API key, no account shown. The tooling (sandbox builder, terminal driver, Playwright + xterm.js renderer) lives outside the repo in `~/Documents/session-groups-demo/`, with its own README for re-running it. Unverified: whether the directory's listing shows README images given by relative path.
- **Proposal for the owner (a new decision, partly superseding D-35):** bring that demo tooling into the repo as `demo/`, outside `plugin/`, with its own `package.json` (Playwright, xterm.js), and the dummy key made at run time, not committed (S4-5 would refuse one). It doubles as the reviewer's sample data that Policy 3.D asks for (F-114). Until the owner decides, it stays outside.

## Notes for next session

**Session 2026-12-15 (version 0.1.3, D-50 to D-52, A-011).** The portal refused 0.1.2 on 2026-12-13: it takes mods only from Verified organizations (F-130), and it found `$` handed to other files (F-131). The owner asked for Verified status; on 2026-12-13 the portal still said no. Version 0.1.3 fixes what code can fix, and until the directory opens people install it from this repository (D-50). It is on `main`, **with no tag**: the portal hasn't validated it yet, and a finding could change it. The landing page is published (D-51). **Next, task 9:**
1. The owner validates `main` in the portal (plugin path `plugin`). Look for: `MOD_CAPABILITY_USE_NOT_PLAIN` gone, and whether `LOCAL_CODE_MOD` is still there (if it is, the organization isn't Verified yet, and nothing in the code changes that).
2. If it only lacks Verified, wait for that. If `MCP_FORWARDS_CREDENTIAL_ENV` stays, appeal it (F-132).
3. When nothing in the code is left: `claude plugin tag --dry-run plugin`, `git tag -s session-groups--v0.1.3` on `main`, push with the owner's go-ahead, and **submit tracking that tag**, not 0.1.2. If `plugin/` changes first, raise the version: people who installed 0.1.3 get nothing new otherwise (F-133).

The older notes below still say 0.1.1 and 0.1.2; this one stands.

**Session 2026-12-13, later (version 0.1.2, D-49, A-010).** The owner accepted proposal 1. On branch `phase/P5-engines` (from `phase/P5-fixes`): `plugin.json` declares `"engines": {"claude-code": ">=2.1.333"}` and version `0.1.2`; the README, SPEC *Target*, landing page and `site/README.md` say "2.1.333 or later". The floor was checked, not only read: 2.1.332 can't load the module, 2.1.333 passes `validate` and all 140 tests (F-128). `network` was not declared. The owner also pasted the "Design guidelines" page: it covers MCP Apps only, so Policy 3.I doesn't apply here (F-129). **Released 2026-12-13, with the owner's go-ahead:** `phase/P5-fixes` and `phase/P5-engines` pushed, CI green on both; merged into `main` as `929ce3e` (signed), CI green on `main`; tag `session-groups--v0.1.2` checked with `claude plugin tag --dry-run plugin`, made with `git tag -s` on `929ce3e`, pushed, GitHub shows it verified, CI green on the tag. **Next: task 9, the owner submits tracking `session-groups--v0.1.2`**, not 0.1.1; in the portal, Validate first (proposal 4). Still open: proposals 2 to 4 below; a CI job on 2.1.333 would keep the declared floor true (not proposed as a decision yet).

**Session 2026-12-13 (guidance re-check before task 9, CONTRIBUTING, A-009).** Requested by the owner before submitting: the directory docs and the Policy were read again (F-122 to F-127, PLATFORM-FACTS §2i), and `CONTRIBUTING.md` was added at the root (outside `plugin/`, so the tag and the submission are unchanged). The tag `session-groups--v0.1.1` passes every published check: fresh clone, `validate --profile directory --strict` clean on 2.1.346, 54 files in `plugin/`, none over 256 KiB, only `.ts`, `.tsx`, `.json`, `.md`, `.png` and `LICENSE`, no `.gitattributes`, no names invalid on Windows or macOS, archive 1.4 MB, README 1,569 words outside code with images only as Markdown images. **What the docs can't settle:** the directory has rules of its own for mod code that only the portal's Validate applies (F-122). **Proposals for the owner, all before task 9** (proposal 1 accepted and done the same day as D-49, version 0.1.2, see the next note; the others not done; the first two need a version 0.1.2 and a new tag, because they change `plugin/`):
1. Declare the version floor in `plugin.json`: `"engines": {"claude-code": ">=2.1.333"}` (the mod uses `ui.key`, F-127), and say it in the README's *Requirements* ("Needs Claude Code 2.1.333 or later; tested on …"). Optionally `"network": {"hosts": []}` to state there is no network. Without the floor, someone on 2.1.287–2.1.332 can install a plugin that can't work.
2. README *Install*: name `/plugin directory` (F-126) instead of only "search for Session Groups". Keep the advice line from `validate` out: it is for a marketplace this repo doesn't run.
3. Policy 3.D (sample data for the reviewer) is the documented gap: the plugin works on the reviewer's own chats, but the README has no "try it with sample data" path. The demo-tooling proposal in *Parked* would cover it.
4. In the portal, select **Validate** and read the report before **Submit for review**; if it shows any finding about the mod, stop and bring it back to a session (a Validate draft counts toward the 10 a day, F-104).

Not found: the "design guidelines for Software" that Policy 3.I now names (F-124).

**State (2026-12-09, release 0.1.1).** Tasks 1–8 done; 0.1.0 released (`main` = `909eab0`, signed tag `session-groups--v0.1.0`). The S-9 review found 10 issues; all are fixed on `phase/P5-fixes`, version 0.1.1 (A-007). The owner approved the two caret snapshots again (`5d853de`); the redrawn icon (D-47, `bd7cf50`) and the landing page with it (`d5ab476`) are on the branch too. The icon passes F-40 and F-121 and `claude plugin validate --profile directory --strict plugin` passes on a fresh clone (a local, ignored `plugin/.DS_Store` makes it warn in a working copy; it is never committed). By the owner's choice the icon is not in the CHANGELOG. Then: `phase/P5-fixes` merged into `main`, tag `session-groups--v0.1.1` (checked with `claude plugin tag --dry-run plugin`, made with `git tag -s`), pushed with the owner's go-ahead; see the audit log for the push and CI. Next: **task 9, the owner submits tracking `session-groups--v0.1.1`**; then record the submission in the audit log.

**Lesson (2026-12-09).** Two sessions worked in this one checkout at once, and `git add -A` swept the other session's landing page into two fix commits. Before staging, check `git status` for files this session didn't change, and stage by path when another session may be at work.

**Task 9, what the portal asks (F-104), with suggested answers:**
- Repository `moiam/session-groups` · plugin path `plugin` · branch or tag: `session-groups--v0.1.3` once it exists (see the 2026-12-15 note; was 0.1.2). Repository and path can't change after submitting (F-34); the tracked tag can, so a later release means a new tag and pointing the listing at it.
- Listing details come from `plugin.json` and `plugin/README.md`; the icon from `plugin/.claude-plugin/icon.png`, taken on this first save only (F-40).
- Data handling, true to the README: *reads personal data?* It reads, on the user's machine, the metadata of their Claude Code sessions (folder, branch, title, session ID, time), never message text; *stores?* only group names, colors, rules and session IDs, in Claude Code's plugin storage on the machine; *sends data elsewhere?* no, no network at all; *how long?* until the user deletes the groups or the storage file, or uninstalls; *for under-18s?* not aimed at them.
- Compliance: the owner's contact email and the four acknowledgements (the Terms are F-119).
- Review: "GitHub push webhook" (default) and auto-publish off (default: a reviewer publishes each version), unless the owner prefers otherwise.
- At most 10 submissions a day, drafts included (F-104).

**After submitting:** record the submission (date, status) in the audit log; task 10 logs the review's answer, and fixes go through the normal workflow on a branch, then a new version and tag (F-36). P5 closes when the submission is recorded and the gate entry is signed.

**Session 2026-12-09 (landing page, A-008).** Outside this brief's tasks, requested by the owner: `site/index.html` is a static landing page, outside `plugin/` and not published with the plugin; `site/README.md` maps each claim to its source. The icon item in *Parked* is closed, and A-006's wrong "S-1 warns ICON_MISSING" line is corrected in A-008 (not rewritten). Branch found: `phase/P5-fixes`, not `phase/P5-review` as above; it has uncommitted changes in `plugin/hooks/` and `plugin/tests/` that this session did not make. They were left alone; sensors pass with them.

**Earlier notes still true:** the demo tooling stays outside the repo in `~/Documents/session-groups-demo/` (proposal to bring it in pending, see Parked); the README's directory install line can be made exact once the listing exists.
