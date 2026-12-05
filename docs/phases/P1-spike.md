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

**Update 2026-12-05: spike v3 (keyboard-first).** Owner tested pane, `here` and band: all clickable, none keyboard-navigable without a click or Ctrl+X Tab (F-52, F-53). New requirements D-25 (keyboard works the moment the list opens), D-26 (number keys pick within the folder under the cursor), D-27 (only the current chat's folder starts expanded). Spike v3 implements them: `/groups-spike` shows the list in the band above the prompt and drives it from the prompt's own keys via `ui.key` on `Prompt` (F-51): ↑↓ move a `❯` cursor, Enter opens a folder or resumes, ←→ collapse/expand, Tab jumps to the next folder, 1–9/0 resume within the cursor's folder, typing filters, Backspace edits the search, Esc closes. Symbols by default (`●` in group color), emoji via `marker_style` (D-20). `/groups-spike pane` keeps the old pane for comparison. Spike file: `~/.claude/dev-mods/0f79d5f6-0b4f-43b5-90ee-2ccd24e33e42/session-groups-spike/hooks/register.tsx` (validated; outside the repo). Findings file: `~/.claude/session-groups-spike-findings.json` (counts and yes/no only; U-16 logs key kinds).

**Next step:**
1. Owner tests spike v3 in a separate terminal: do arrows move the cursor at once? Do numbers follow the folder? Does Esc hand keys back? Does a long list scroll with the cursor?
2. If v3 works: answer Q-6 (band + prompt keys) and mark D-25 Accepted.
3. Still open: labels in `/resume` (U-1–U-3, U-9) with `/groups-spike label on`; `/color` values (U-10); other-project resume (U-5); D-24 title label format.
4. Then move verified U-* to PLATFORM-FACTS, update SPEC §4.5 (panel rules → keyboard list rules from D-21, D-22, D-25–D-27), write audit entry A-002, and ask the owner to sign off P1.
