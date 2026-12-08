# P4: Experience (the grouped list)

**Status:** 🔵 In progress (started 2026-12-08) · **Branch:** `phase/P4-experience`

## Goal
What the user sees: the `/groups` list in the band above the prompt, keyboard-driven from the moment it opens, with headers, collapse, search in the prompt box, Enter-to-resume and a way back. No session titles are changed (D-33).

## Read first
[SPEC.md](../SPEC.md) §4.2 (R-RULE-8), §4.3, §4.5 to §4.7, §7 · PLATFORM-FACTS F-12, F-45 to F-68 · DECISIONS D-20 to D-33 · P1 notes in [P1-spike.md](P1-spike.md)

## Tasks
1. [x] `hooks/ui/`: the list in `AbovePrompt` driven by `ui.key` on `Prompt` (R-PNL-1 to R-PNL-5), terminal surface; colors and contrast (R-CLR-1 to R-CLR-3)
2. [x] Enter-to-resume (R-PNL-6), other-project rows (R-PNL-7), busy state (R-PNL-8)
3. [x] Search in the prompt box: `prompt.edit` / `prompt.change` mirroring, painted draft, framed search field (R-PNL-9)
4. [x] Way back: notice, back row, `/groups back` (R-PNL-11)
5. [ ] Manual assignment: `/groups add`, `/groups unassign` (R-RULE-8); design and owner-test a key to assign from inside the list. *Built: `Ctrl+X X` opens a group picker (D-41, owner's choice; `Ctrl+X G` worked in the owner's session and is the fallback). To confirm: `Ctrl+X X` arrives*
6. [x] `marker_style` setting (R-SET-1)
7. [ ] S-7 approved-output tests: list snapshots with collapsed, expanded, empty, search, no results, ↗ rows, back row. **Owner reviews and approves each snapshot.** *11 snapshots approved by the owner 2026-12-08 (their hint line then changed to `Ctrl+X X`, at the owner's request); 1 added after, pending: untitled chats and chats outside git*
8. [x] S-8 performance: prompt-key p95 over 50 runs; list open time with 1,000 synthetic sessions
9. [ ] Owner walkthrough in a real session: open, move, search, resume, back, assign

## Out of scope
README polish, submission.

## Sensors
S-1 to S-8; S-9; S-10.

## Exit criteria
- [ ] Every R-PNL, R-CLR, R-SET rule and R-RULE-8 has a passing test
- [ ] Snapshots approved by owner
- [x] R-PERF-1 and R-PERF-2 met (S-8 on the owner's machine: key p95 1–2 ms, open 0.24 s; recheck at the gate)
- [ ] Owner walkthrough done; audit entry signed off

## Parked
- Untitled chats show the first 8 characters of their ID; `HEAD` (detached) shows as a branch. Revisit if the walkthrough finds them noisy.
- The README must say the list takes the prompt's keys, Enter included, while it is open (F-94, C-11): P5.

## Notes for next session
- **State (2026-12-08):** tasks 1–4, 6, 8 done and tested (113 tests; S-1 to S-8 pass on every commit). Commits on `phase/P4-experience`: `947eceb` (list, keys, search, resume, way back, marker_style), `d49c9b7` (group picker, S-8), `b0e8288` (S-7 snapshots), and the session close. Nothing pushed; `main` (P3 merge `2abb7fb`) not pushed either.
- **Waiting on the owner:**
  1. ~~Review the 11 snapshots~~ approved 2026-12-08. Review the new one, "untitled chats and chats outside git", in `tests/snapshots/list.ts`.
  2. ~~D-41~~ decided: `Ctrl+X X`; try that it arrives (and doesn't close an open pane). If not, back to `Ctrl+X G`.
  3. Pink → `magentaBright`, purple → `magenta` (`hooks/ui/lines.ts`, `TERMINAL_COLOR`): no fact gives `/color`'s pink and purple as terminal colors; confirm they look right, side by side with `/color`.
  4. Sign off A-005.
- **Walkthrough (task 9):** `claude --plugin-dir ~/Documents/session-groups` in a project with several chats, then check what the kit can't (F-92): `/groups` opens with the cursor on this chat; ↑↓, ←→, Tab, digits; typing searches and the box shows the text (does `/` in the search open Claude Code's command menu?); Enter on a chat of this project resumes it in place and a toast names `/groups back`; Enter on another project's chat shows its `cd … && claude --resume` command; Enter while Claude is working warns; `/groups back` returns; `Ctrl+X X` opens the picker and Enter/digit assigns; Esc closes and clears the box; `marker_style` emoji in the plugin settings.
- **Known limits:** the kit can't fake a successful `session.load`, so the toast after a resume and setting the back pointer are only tested up to the load (F-92). The prompt draft after a load is untested.
- **Then:** fix what the walkthrough finds, run S-9 (`/code-review` of the branch), tick the exit criteria, merge to `main` after sign-off.
