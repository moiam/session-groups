# P1: Spike, verify the platform

**Status:** 🟡 Awaiting sign-off (started 2026-12-03, exit criteria met 2026-12-06) · **Branch:** `phase/P1-spike`

## Goal
Answer every `U-*` question in [PLATFORM-FACTS.md §3](../PLATFORM-FACTS.md#3-unverified-to-check-in-p1) with **throwaway** code, before real code depends on the answers. A failed check changes the spec, not finished work.

## Read first
[PLATFORM-FACTS.md](../PLATFORM-FACTS.md) · [SPEC.md](../SPEC.md) §4.4, §4.5, §4.7 · [DECISIONS.md](../DECISIONS.md) D-06, D-14, D-15

Then load Claude Code's `plugin-authoring` skill. It explains where a development mod lives, how it loads, and where the API types are.

## Tasks
1. [x] Create a disposable mod `session-groups-spike` in the session's development mods folder (as the plugin-authoring skill says). **Not** in this repository.
2. [x] U-7: register `/groups-spike`; echo its arguments.
3. [x] U-6: open a pane with two fake groups; collapse/expand with `Space`; move with arrows.
4. [x] U-4: read metadata (R-SES-2 fields only) for all local sessions with `$.fs` partial reads; print counts and elapsed time. **Print no titles or IDs into any file in the repo.**
5. [x] U-5: a pane button resumes a same-project session; another tries an other-project id; record the error.
6. [x] U-1, U-2, U-3, U-9: on `classic.UserPromptSubmit`, set a test title `🔵 Spike · <title>`; check `/resume` display, search, restart, `/rename` interaction, timing of the AI title. *Owner saw a labeled title in `/resume` and dropped labels (D-33); timing partly answered by F-59.*
7. [x] U-8: add `userConfig.label_titles`; read it from the module.
8. [x] U-10: record `/color`'s accepted values.
9. [x] Owner: U-11. Owner supplied https://claude.com/docs/directory/publish; answered by F-25 to F-38.
10. [x] Move each answered `U-*` to §1 or §2 of PLATFORM-FACTS.md as `VERIFIED` with its evidence.
11. [x] Any result that contradicts SPEC → add a `Proposed` decision and stop for the owner.

## Out of scope
Production code, tests, repo `hooks/` folder. Spike code is never committed; only its findings are.

## Guides
PLATFORM-FACTS.md; plugin-authoring skill; `claude-code.d.ts` types.

## Sensors
`claude plugin validate <spike folder>`; S-10 owner walkthrough of the spike pane and labels.

## Exit criteria
- [x] Every `U-*` is `VERIFIED`, or answered with a decision (F-55 to F-68; D-33 for U-1–U-3, U-9)
- [x] Owner has seen the spike pane and a labeled title in `/resume` (2026-12-05, 2026-12-06)
- [ ] Audit entry with findings, `Sign-off: Approved` (A-002, Pending)

## Parked
- Assigning a chat to a group from inside the list (typed keys go to the search) → P4 task 5.
- UI smoke test that mounts a tree, to catch errors only a render shows (F-63) → P2 task 7.
- The title was in the 256 KiB tail for only 18 of 36 sessions (F-65) → P3 session reader: wider read window or fallback, decided with S-6 samples.
- Whether the name `/groups` clashes with a built-in → `claude plugin validate` in P2 (F-67).

## Notes for next session

**State (2026-12-06): P1 exit criteria met; awaiting the owner's sign-off of A-002.** If A-002 says `Approved`, mark P1 ✅ in WORKFLOW.md, merge `phase/P1-spike` into `main` and start P2 from [P2-skeleton.md](P2-skeleton.md). If it says `Changes requested`, do what it lists first.

**What P1 settled (read these, not the chat):** SPEC v0.3 (§1, §2, §4.2–§4.7, §5–§8 rewritten); DECISIONS D-20 to D-33 (all Accepted, D-24 superseded; still open elsewhere: Q-4, Q-5); PLATFORM-FACTS F-45 to F-68. In short: the list lives in the band above the prompt and is driven by the prompt's own keys (`ui.key` on `Prompt`); the search text is the prompt box's draft; Enter resumes same-project chats, other projects show a `cd … && claude --resume …` line; `/groups back` works because the load runs after the command hook returns; chats can be assigned to a group by hand (`/groups add`), else rules apply; the plugin never changes session titles; colors are `/color`'s eight, ordered for contrast.

**Spike (throwaway, never in the repo):** `~/.claude/dev-mods/<session>/session-groups-spike/`, last version v3.5 (validated, `tsc` clean). Run it with `cd ~/Documents && claude --plugin-dir <that folder>`. Findings (counts and yes/no only) in `~/.claude/session-groups-spike-findings.json`. It can be deleted after sign-off; its findings are all in PLATFORM-FACTS.

**Surprises worth remembering:** a `<Button>` without `key` makes the whole render hook skip and neither validate nor `tsc` sees it (F-63); Space arrives as the named key `space` (F-56); a variable named `on` inside `register` fails validate (`"on" is declared again`).
