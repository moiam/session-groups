# P3: Domain (sessions, rules, store)

**Status:** ✅ Closed 2026-12-08 (started 2026-12-07) · **Branch:** `phase/P3-domain`

## Goal
All logic without UI: read session metadata safely, match sessions to groups, store settings. Fully tested.

## Read first
[SPEC.md](../SPEC.md) §4.1–4.4, §4.6, §7 · [HARNESS.md](../HARNESS.md) §2–3 · PLATFORM-FACTS F-1, F-2, F-24 and P1 results for U-4, U-7

## Tasks
1. [x] Synthetic sample sessions in `tests/fixtures/`: every R-SES-2 field, every fallback, unknown record types, malformed lines, sidechain sessions, large files. **Every message record holds the sentinel text `SENTINEL-CONTENT-MUST-NOT-LEAK`.** Done 2026-12-07: samples are TypeScript that builds the JSONL (a test can import only code, F-82) and a fake folder answers the plugin's `$.fs` in tests (F-81); 13 scenarios with their expected results, every record type of F-80, noise the reader must ignore (subagent folders F-83, non-`.jsonl`, links, a folder named `.jsonl`). `tests/fixtures.test.ts` checks the samples themselves; deliberate break (a record without the sentinel) caught
2. [x] `hooks/sessions/`: metadata reader (R-SES-1 to R-SES-5, R-PERF-3). Done 2026-12-07: `scan.ts` decodes six top-level keys and steps over the rest undecoded; `read.ts` reads whole files up to 320 KiB, else a 64 KiB head and a 256 KiB tail; config folder from `CLAUDE_CONFIG_DIR` or `HOME` (F-84). Owner accepted: one-level scanner, a title only in the middle of a large file is missed, `HEAD` shown as is, lossy folder fallback. Tests in `tests/sessions.test.ts`, one per rule; deliberate break (sidechain check removed) caught. Not wired into `register.tsx` yet (T7)
3. [x] S-5 privacy test: the sentinel never appears in any output, stored value or log. Done 2026-12-07: `tests/privacy.test.ts` (tests named `S-5: …`, incl. a tail range starting on every nested `{`) and `scripts/check-privacy.sh` (S5-1 `hooks/sessions/` calls only `$.fs.list/read/stat`, `$.env.get`; S5-2 imports only its own files and `types/`; S5-3 `JSON.parse` only in `scan.ts`, F-85; S5-4 no `console` in `hooks/`). Extend the test to stored values (task 6) and command text (task 7)
4. [x] S-6 format-drift test over the fixtures. Done 2026-12-07: `tests/format-drift.test.ts` (tests named `S-6: …`): reordered keys, spacing, CRLF, `\u` escapes and new nested fields keep the result; removed, retyped (counts as missing, exactly) and renamed fields fall back, never fail or leak. Both sensors run in `scripts/sensors.sh` (pre-commit and CI), which requires at least 4 `S-5: …` and 6 `S-6: …` passing tests. Deliberate break: every S5 rule and both test files caught a break
5. [x] `hooks/rules/`: pure matching (R-RULE-1 to R-RULE-8, manual assignments first). One test per rule ID, named after it. Done 2026-12-08: `hooks/rules/match.ts`, tests in `tests/rules.test.ts`. Owner confirmed R-RULE-2 as written: `*` crosses `/`, a pattern without `*` matches the whole folder only (`~/work/acme*` for its subfolders). For R-RULE-6 the reader now marks a folder guessed from the project folder name (`Session.folderIsGuess`), which folder rules skip. Domain types `Group`, `Rule`, `GroupColor`, `Assignments` in `types/index.d.ts`. Deliberate break: last-match-wins, case-sensitive names, a guessed folder matching, and rules importing `hooks/sessions/` (S4-4) were each caught
6. [x] `hooks/store/`: groups, rules, manual assignments and the way-back pointer in `$.store` (SPEC §5; R-GRP-1 to R-GRP-4, R-RULE-8, R-PNL-11). Collapse state is never stored (R-PNL-5, D-37). `$.store` holds untyped JSON (F-79): the stored shapes are typed in `types/index.d.ts` and checked on every read, so a damaged or older store can't break the plugin Done 2026-12-08: `hooks/store/config.ts` (pure changes, error codes) and `store.ts` (versioned writes, 5 tries, `busy` / `newer-store`), one key `config` holding `{ version, nextId, groups, assignments, back }` (owner approved the design). Group IDs `g<n>` from a stored counter, never reused. Tests in `tests/store.test.ts` against a stand-in that keeps the engine's versioning (F-86); S-5 now also checks what the store keeps. Deliberate break: a stale write taken as written, delete keeping assignments, overwriting a newer store, a new group placed first were each caught
7. [x] `hooks/commands/`: `/groups` subcommand parsing and validation (§4.6, R-CMD-1); text output only, no panel yet Done 2026-12-08: `hooks/commands/parse.ts` (pure, quotes, one-line errors with an example) and `run.ts`; `register.tsx` registers `/groups` (terminal only; text never sent to the model). Owner decisions: quotes for names with spaces, default color D-38, delete via `$.ui.ask`, `back` answered but not working until P4. Name clash (F-67): none among 71 commands under `-p` (F-87); final check in task 8. Tests in `tests/commands.test.ts` through the engine (`tests/fixtures/plugin.ts`); S-5 also covers command text. Deliberate break: text sent to the model, a two-line error, delete without asking, unassign on another chat (caught after strengthening the test)
8. [x] Owner walkthrough: create groups and rules with commands in a real session. Done 2026-12-08 on Claude Code 2.1.339: exactly one `/groups` in the suggestions (F-67 closed, F-87); new, rule, rules, unrule, add, unassign, color, rename, move, back and the errors as specified; the delete dialog opens from the command and only "Delete" deletes (F-89); groups shared by a second terminal and kept after reopening. Asking Claude about the groups, it didn't know what `/groups` had printed; it read the store file with its own tools (F-90). Two fixes came out of it: the `rule` error now says a name with spaces needs quotes (`0d08add`), and the text escapes markdown, since Claude Code drew `*Kotar*` as italics (`9563ff6`, F-91)

## Out of scope
The list (P4).

## Guides
SPEC rule IDs; state contract.

## Sensors
S-1 to S-6; S-9.

## Exit criteria
- [x] Every R-SES, R-RULE, R-GRP, R-CMD rule has a passing test named after it (18 rules, checked 2026-12-08)
- [x] S-5 and S-6 pass
- [x] Owner walkthrough done; audit entry signed off (A-004, 2026-12-08)

## Parked
- **`/groups back` jump:** the command is recognised and answers that it isn't available yet; returning to the previous chat needs the pointer set by resuming from the list (R-PNL-11), so it is built in P4.
- **Untitled chats:** shown by the first 8 characters of their ID (R-SES-2). `/resume` shows the first prompt instead, which the plugin may not read (R-SES-3). How the list shows them is a P4 design point.
- **`· HEAD` on every row:** in repos on a detached HEAD the branch is `HEAD` on every chat (shown as is, owner, T2). Repeated noise in the list; P4 may hide it.
- **README (P5, C-11):** say where the plugin keeps its data (`~/.claude/plugins/store/…json`, F-90) and that it is plain JSON anything on the machine can read.

## Notes for next session
- P3 is closed: A-004 signed off by the owner on 2026-12-08. Next: P4 from its brief.
- **After the sign-off, at the owner's request, two changes** (record them in the P4 audit entry, since A-004 is signed and never rewritten):
  - Duplicate rules are refused (D-39, R-RULE-9, SPEC v0.3.4). Duplicates stored before stay until `/groups unrule`; the owner's store may hold one in "Proyectos personales".
  - Claude Code aligned on **2.1.339**: the owner's CLI, the types laid in `.claude-plugin/types/`, and the CI pin. Sensors pass locally on 2.1.339; CI confirms it on the next push.
- **History rewritten and repository recreated (D-40, 2026-12-08):** every commit hash changed. Old clones must be cloned again; CI run IDs in A-003 and A-004 belong to the deleted repository. The P4 audit entry records it.
- The owner's test groups (Backend, "Proyectos personales") stay in the real store; they're useful for trying P4.
- Command tests go through `tests/fixtures/plugin.ts` (`startPlugin`), which answers everything beneath the plugin: `$.fs`, store, env, `session.id`, registration, toasts and the AskUserQuestion dialog. New engine calls in the plugin need an answer added there (F-81, F-89).
- Command text is markdown (F-91): any new output goes through `runGroups`, which `register.tsx` escapes; text shown elsewhere (the P4 list, toasts) has its own rules, so check them.
