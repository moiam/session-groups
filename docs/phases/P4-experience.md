# P4: Experience (the grouped list)

**Status:** ✅ Closed 2026-12-08 (started 2026-12-08; A-005 signed off) · **Branch:** `phase/P4-experience`

## Goal
What the user sees: the `/groups` list in the band above the prompt, keyboard-driven from the moment it opens, with headers, collapse, search in the prompt box, Enter-to-resume and a way back. No session titles are changed (D-33).

## Read first
[SPEC.md](../SPEC.md) §4.2 (R-RULE-8), §4.3, §4.5 to §4.7, §7 · PLATFORM-FACTS F-12, F-45 to F-68 · DECISIONS D-20 to D-33 · P1 notes in [P1-spike.md](P1-spike.md)

## Tasks
1. [x] `hooks/ui/`: the list in `AbovePrompt` driven by `ui.key` on `Prompt` (R-PNL-1 to R-PNL-5), terminal surface; colors and contrast (R-CLR-1 to R-CLR-3)
2. [x] Enter-to-resume (R-PNL-6), other-project rows (R-PNL-7), busy state (R-PNL-8)
3. [x] Search in the prompt box: `prompt.edit` / `prompt.change` mirroring, painted draft, framed search field (R-PNL-9)
4. [x] Way back: notice, back row, `/groups back` (R-PNL-11)
5. [x] Manual assignment: `/groups add`, `/groups unassign` (R-RULE-8); design and owner-test a key to assign from inside the list. *`Ctrl+X X` opens a group picker (D-41, owner's choice); confirmed in the owner's walkthrough 2026-12-08*
6. [x] `marker_style` setting (R-SET-1)
7. [x] S-7 approved-output tests: list snapshots with collapsed, expanded, empty, search, no results, ↗ rows, back row. **Owner reviews and approves each snapshot.** *The owner approved 11 snapshots on 2026-12-08; marking (D-42) then added `Ctrl+X M mark` to the hint line of nearly all, so by S-7's rule they are pending again. 20 now, all approved by the owner on 2026-12-08: the 11 (only the hint line changed), untitled chats and chats outside git, three for D-42, one for D-43's bar, one for D-44's question, three for D-45 (the group bar, the color picker, renaming)*
5b. [x] Several chats at once (owner, 2026-12-08, D-42, R-PNL-12): mark with `Ctrl+X M` / `Shift+↑↓`, move them or take them out of their groups with `Ctrl+X X`, make a new group from the picker. *Confirmed in the owner's walkthrough 2026-12-08*
5c. [x] Actions menu on Space (owner, 2026-12-08, D-43, R-PNL-13): the owner found the chords hard; Space with the search empty shows M mark · X group · N new group, and the bar stays until Space or Esc (owner). *Confirmed in the owner's walkthrough 2026-12-08*
5d. [x] Delete from the list (owner, 2026-12-08, D-44, R-PNL-14): D on a group asks, D again deletes it; D on chats takes them out of their groups. *Confirmed in the owner's walkthrough 2026-12-08*
5e. [x] The bar's two levels (owner, 2026-12-08, D-45, R-PNL-13 to R-PNL-15): chats M/X/N; a group's header C color, R rename, D delete; Ungrouped none. *Built and tested; the owner accepted it with A-005*
8. [x] S-8 performance: prompt-key p95 over 50 runs; list open time with 1,000 synthetic sessions
9. [x] Owner walkthrough in a real session: open, move, search, resume, back, assign. *Done 2026-12-08: the owner tried every step, the Space bar, marking, the picker, new groups and deleting, and reported it all works*

## Out of scope
README polish, submission.

## Sensors
S-1 to S-8; S-9; S-10.

## Exit criteria
- [x] Every R-PNL, R-CLR, R-SET rule and R-RULE-8 has a passing test (R-PNL-6's successful load only up to the load, F-92)
- [x] Snapshots approved by owner (all 20, 2026-12-08)
- [x] R-PERF-1 and R-PERF-2 met (S-8 on the owner's machine: key p95 1–2 ms, open 0.24 s; recheck at the gate)
- [x] Owner walkthrough done (2026-12-08); audit entry A-005 signed off (2026-12-08)

## Parked
- Untitled chats show the first 8 characters of their ID; `HEAD` (detached) shows as a branch. Revisit if the walkthrough finds them noisy.
- The README must say the list takes the prompt's keys, Enter included, while it is open (F-94, C-11): P5.

## Notes for next session
- **State (2026-12-08):** tasks 1–4, 6, 8 done and tested (129 tests; S-1 to S-8 pass on every commit). Commits on `phase/P4-experience`: `947eceb` (list, keys, search, resume, way back, marker_style), `d49c9b7` (group picker, S-8), `b0e8288` (S-7 snapshots), and the session close. Nothing pushed; `main` (P3 merge `2abb7fb`) not pushed either.
- **Waiting on the owner:**
  1. Snapshots: the 11 approved on 2026-12-08 changed only in the hint line (`Ctrl+X M mark`); re-approve them, and review the nine new ones (untitled/no branch, marked chats, picker for marked chats, naming a new group, the Space bar, the delete question, the group bar, the color picker, renaming) in `tests/snapshots/list.ts`.
  2. ~~D-41~~ decided: `Ctrl+X X`; try that it arrives (and doesn't close an open pane). If not, back to `Ctrl+X G`.
  3. Pink → `magentaBright`, purple → `magenta` (`hooks/ui/lines.ts`, `TERMINAL_COLOR`): no fact gives `/color`'s pink and purple as terminal colors; confirm they look right, side by side with `/color`.
  4. Sign off A-005.
- **Walkthrough (task 9):** `claude --plugin-dir ~/Documents/session-groups` in a project with several chats, then check what the kit can't (F-92): `/groups` opens with the cursor on this chat; ↑↓, ←→, Tab, digits; typing searches and the box shows the text (does `/` in the search open Claude Code's command menu?); Enter on a chat of this project resumes it in place and a toast names `/groups back`; Enter on another project's chat shows its `cd … && claude --resume` command; Enter while Claude is working warns; `/groups back` returns; `Ctrl+X X` opens the picker and Enter/digit assigns; `Ctrl+X M` and `Shift+↑↓` mark chats (✓), `Ctrl+X X` moves them all, "↩ Out of their groups" takes them out, "+ New group…" takes a name typed in the box (accents, paste) and Enter makes it; Esc unmarks; Space (search empty) shows the actions bar, M / X / N act and it stays, Space or Esc hide it; D on a group asks and D again deletes it, D on chats takes them out; Esc closes and clears the box; `marker_style` emoji in the plugin settings.
- **Known limits:** the kit can't fake a successful `session.load`, so the toast after a resume and setting the back pointer are only tested up to the load (F-92). The prompt draft after a load is untested.
- **Walkthrough done 2026-12-08:** the owner reported everything works. `main` and `phase/P4-experience` pushed after it, as the owner asked.
- **After the walkthrough (owner, 2026-12-08):** the bar split in two levels, with C color and R rename on a group (D-45); to try.
- **S-9 done 2026-12-08:** 7 findings, 6 fixed with tests, 1 not a defect (A-005).
- **Closed 2026-12-08:** the owner approved the 20 snapshots and signed A-005; P4 merged into `main`.
- **Next session:** P5 (hardening and submission) starts from CLAUDE.md. Carried over: the README must say the list takes the prompt's keys, Enter included, while it is open (F-94, C-11).
