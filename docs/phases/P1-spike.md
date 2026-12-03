# P1: Spike, verify the platform

**Status:** 🔵 In progress (started 2026-12-03) · **Branch:** `phase/P1-spike`

## Goal
Answer every `U-*` question in [PLATFORM-FACTS.md §3](../PLATFORM-FACTS.md#3-unverified-to-check-in-p1) with **throwaway** code, before real code depends on the answers. A failed check changes the spec, not finished work.

## Read first
[PLATFORM-FACTS.md](../PLATFORM-FACTS.md) · [SPEC.md](../SPEC.md) §4.4, §4.5, §4.7 · [DECISIONS.md](../DECISIONS.md) D-06, D-14, D-15

Then load Claude Code's `plugin-authoring` skill. It explains where a development mod lives, how it loads, and where the API types are.

## Tasks
1. [ ] Create a disposable mod `session-groups-spike` in the session's development mods folder (as the plugin-authoring skill says). **Not** in this repository.
2. [ ] U-7: register `/groups-spike`; echo its arguments.
3. [ ] U-6: open a pane with two fake groups; collapse/expand with `Space`; move with arrows.
4. [ ] U-4: read metadata (R-SES-2 fields only) for all local sessions with `$.fs` partial reads; print counts and elapsed time. **Print no titles or IDs into any file in the repo.**
5. [ ] U-5: a pane button resumes a same-project session; another tries an other-project id; record the error.
6. [ ] U-1, U-2, U-3, U-9: on `classic.UserPromptSubmit`, set a test title `🔵 Spike · <title>`; check `/resume` display, search, restart, `/rename` interaction, timing of the AI title.
7. [ ] U-8: add `userConfig.label_titles`; read it from the module.
8. [ ] U-10: record `/color`'s accepted values.
9. [x] Owner: U-11. Owner supplied https://claude.com/docs/directory/publish; answered by F-25 to F-38.
10. [ ] Move each answered `U-*` to §1 or §2 of PLATFORM-FACTS.md as `VERIFIED` with its evidence.
11. [ ] Any result that contradicts SPEC → add a `Proposed` decision and stop for the owner.

## Out of scope
Production code, tests, repo `hooks/` folder. Spike code is never committed; only its findings are.

## Guides
PLATFORM-FACTS.md; plugin-authoring skill; `claude-code.d.ts` types.

## Sensors
`claude plugin validate <spike folder>`; S-10 owner walkthrough of the spike pane and labels.

## Exit criteria
- [ ] Every `U-*` is `VERIFIED`, or answered with a `Proposed` decision
- [ ] Owner has seen the spike pane and a labeled title in `/resume`
- [ ] Audit entry with findings, `Sign-off: Approved`

## Parked
—

## Notes for next session

**State (2026-12-03, end of first spike session).** Spike mod lives outside the repo at `~/.claude/dev-mods/<session>/session-groups-spike/`. Test it in a *separate* terminal: `cd ~/Documents && claude --plugin-dir <that folder>` (Enter on a session swaps that window's conversation). It records counts, timings and yes/no answers only (no titles) to `~/.claude/session-groups-spike-findings.json`; `/groups-spike report` prints the same.

**Spike commands:** `/groups-spike` (pane) · `here` (list placed in the conversation) · `band` (list above the prompt, toggles) · `back` · `label on|off` · `report` · anything else echoes its args.

**Verified so far:** U-4 metadata read of 12 sessions in 25–51 ms (11/12 titles found in the file tail; no `custom-title` records exist locally yet, so their field names are still unseen). U-5 same-project resume works (`loaded`); other-project not yet tried. U-6 pane opens (`isPlaced: true`) and collapse/expand persists. U-7 args reach `command.run` (headless run). U-8 module receives `userConfig` defaults. U-1 `classic.SessionStart` fires with `source: resume` after a panel resume.

**Owner feedback that changed the design (see D-20 to D-24):** wants the full `/resume` list grouped, searchable, with "you are here"; no way back after resuming was a problem; dislikes the side panel (it docks beside the transcript in fullscreen layout, F-45); prefers Claude Code symbols over emoji, configurable.

**Next step:** owner compares `here` / `band` / pane (Q-6) and tests `back`, then labels in `/resume` (U-1–U-3, U-9) and `/color` values (U-10). Then move findings into PLATFORM-FACTS and write audit entry A-002.
