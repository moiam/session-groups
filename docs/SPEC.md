# Session Groups: Specification

| | |
|---|---|
| **Status** | Draft v0.3.10 (P1 spike findings applied 2026-12-06; collapse state not stored, D-37, 2026-12-07; `~` in folder patterns only, soft `default` color for new groups D-38, command details in §4.6, duplicate rules refused R-RULE-9 D-39, 2026-12-08; P4: `/groups` alone opens the list, 2026-12-08; v0.3.6: `HEAD` is no branch, untitled chats read "Untitled", owner 2026-12-08; v0.3.7: marking and moving several chats, new group from the list, R-PNL-12, D-42; v0.3.8: Space actions menu, R-PNL-13, D-43; v0.3.9: delete from the list, R-PNL-14, D-44; v0.3.10: the bar's chat and group levels, color and rename from the list, R-PNL-15, D-45) |
| **Plugin slug** | `session-groups` (confirmed 2026-12-08, D-10) |
| **Display name** | Session Groups |
| **Target** | Claude Code in the terminal (designed on 2.1.335, spike-verified on 2.1.337, macOS); needs 2.1.333 or later, declared in `plugin.json` `engines` (D-49, F-128) |
| **Distribution** | Anthropic plugin directory, claude.ai/directory/manage |

Every behavior below has a rule ID (`R-…`). Tests name the rule they check (HARNESS.md §3). Words in `MUST` / `MUST NOT` are hard requirements.

---

## 1. Summary

A Claude Code plugin that sorts terminal chat sessions into **named, color-coded groups**. Groups fill **automatically from rules** (project folder, git branch, session name), any chat can also be **assigned to a group by hand**, and groups cover **all projects**. The `/groups` command opens a **grouped list in the band above the prompt**, driven from the keyboard like `/resume`: headers collapse and expand, typing searches, **Enter resumes** the selected session, and `/groups back` returns to the previous one. The plugin **never changes session titles**.

## 2. Goals and non-goals

### Goals (v1)
- G1: Create, rename, recolor, reorder and delete named groups.
- G2: Put sessions in groups automatically with rules, including past sessions, or by hand for one chat.
- G3: A grouped resume list: headers, collapse/expand, usable from the keyboard the moment it opens, search, Enter to resume, a way back.
- G4: Groups stand apart at a glance, in Claude Code's own symbols and colors.
- G5: Pass Anthropic's automated and human directory review on the first submission.

### Non-goals (v1)
- Changing the built-in `/resume` picker. Claude Code offers no extension point for it (F-11, F-60).
- Replacing or overriding `/resume`.
- Changing session titles, such as group labels in `/resume`: plain text there, of no use to the owner (D-33).
- Setting `/color` automatically. There's no documented way (F-22, F-60).
- Status-line badge, sync, export (v2 backlog, §9).
- Network access, accounts, telemetry. Native Windows.

## 3. Constraints

| ID | Constraint | Source |
|---|---|---|
| C-1 | Standard bundle: `.claude-plugin/plugin.json`, `README.md`, `LICENSE`, component folders | F-20 |
| C-2 | Slug can't change after publishing; `displayName` for labels | F-21 |
| C-3 | Local only: no network, MCP server, credentials | Owner (D-01) |
| C-4 | Read Claude Code's files as metadata only; never write them | D-06 |
| C-5 | Built as a Claude Code hooks module (TypeScript); the list lives in the band above the prompt | D-14, D-23 |
| C-6 | Terminal surface only in v1 | D-02 |
| C-7 | Plugin source stays readable: no minified or bundled output in the plugin folder | F-28 |
| C-8 | No lockfile or package install inside the plugin folder; dev tooling (if any) lives outside it | F-28 |
| C-9 | Plugin folder: ≤ 512 files, each non-image file < 256 KiB, no symlinks, no `..` paths | F-27, F-28 |
| C-10 | README ≥ 40 words and describes everything the plugin reads, runs, sends or fetches | F-27, F-33 |
| C-11 | Every behavior the security scan could notice (reading session files, reading the prompt box while the list is open) is disclosed in the README | F-31 |

## 4. Behavior

### 4.1 Groups
- **R-GRP-1** A group has a name (1–40 characters, no tabs or newlines, unique ignoring case), a color from the palette (R-CLR-1) and a position. Whether a group is collapsed is not a property of the group: it lives only while the list is open (R-PNL-5, D-37).
- **R-GRP-2** Group position sets display order and rule priority.
- **R-GRP-3** Deleting a group deletes its rules and its manual assignments. Sessions are never touched.
- **R-GRP-4** A new group is placed last.

### 4.2 Rules
- **R-RULE-1** Rule types: `folder` (the session's working folder), `branch` (its git branch), `name` (its title).
- **R-RULE-2** Patterns are globs: `*` any run of characters, `?` one character. A leading `~` in a **folder** pattern expands to the home folder; in branch and name patterns it is literal (owner, 2026-12-08). `folder` and `branch` match case-sensitively, `name` ignoring case.
- **R-RULE-3** Matching: a manual assignment (R-RULE-8) first; then groups in position order, rules within a group in their order. **The first match wins.**
- **R-RULE-4** A session with no manual assignment and matching no rule is **Ungrouped**, always shown last.
- **R-RULE-5** Rule membership is computed each time it's needed, never stored per session, so rules apply to past sessions too. Only manual assignments are stored (R-RULE-8).
- **R-RULE-6** A session with no folder or branch data can match only `name` rules or a manual assignment.
- **R-RULE-7** To group one specific session, assign it by hand (R-RULE-8).
- **R-RULE-9** A group never holds the same rule twice: adding a rule of the same kind with the same pattern (names ignoring case, a folder's trailing `/` ignored) is refused with a one-line error naming the rule it already has (D-39, owner, 2026-12-08). Duplicates stored before this rule stay until removed with `/groups unrule`.
- **R-RULE-8** Manual assignment (D-32): `/groups add <group>` puts the current chat in a group; `/groups unassign` hands it back to the rules. Assignments are stored by session ID in `$.store` and win over rules. Assigning from inside the list is designed in P4: typed keys go to the search there (R-PNL-9), so it needs a key the search doesn't take.

### 4.3 Colors
- **R-CLR-1** Colors: first `default`, a soft color that doesn't stand out, then `/color`'s eight colors (F-62) in this order, so neighbouring groups differ most in hue: blue, orange, green, pink, cyan, yellow, purple, red. A new group is `default` unless a color is given (D-38). Ungrouped has no color (dim), and a `default` group must still look different from it (P4).
- **R-CLR-2** Drawn in Claude Code's symbol style by default: a `●` in the group's color (D-20, D-30). Terminal color names follow the terminal's theme; orange is Claude's theme key `claude` (F-61). Emoji only with `marker_style: emoji` (R-SET-1).
- **R-CLR-3** Contrast (D-31): a blank line before each group, the group name bold in its color, and a `▎` in its color at the start of each chat row.

### 4.4 Session data (read-only)
- **R-SES-1** Source: `${CLAUDE_CONFIG_DIR:-~/.claude}/projects/*/*.jsonl`, read only by `hooks/sessions/`.
- **R-SES-2** Fields and fallbacks:

  | Field | Source | Fallback |
  |---|---|---|
  | Session ID | File name | (required) |
  | Folder | `cwd` of the first record that has one | Decoded project folder name |
  | Branch | `gitBranch` of the first record that has one, unless it is `HEAD`: Claude Code's value outside a git repository (F-96) | none |
  | Title | Last `custom-title` (`customTitle`), else last `ai-title` (`aiTitle`) (F-59) | First 8 characters of the ID (for `name` rules); the list and messages show **Untitled**, dimmed (owner, 2026-12-08) |
  | Last active | File modification time | (always present) |

- **R-SES-3** MUST NOT read, keep, log or show message text, tool input or output, attachments, file snapshots, cost or account records. Lines are filtered by record type before parsing.
- **R-SES-4** Background agent sessions (`isSidechain`) and sessions with no conversation are skipped.
- **R-SES-5** An unknown record type or a malformed line is skipped, never fatal.

### 4.5 The `/groups` list
- **R-PNL-1** `/groups` with no arguments opens the list in the band above the prompt (D-23). It works from the keyboard at once, with no click or focus chord: keys typed at the prompt drive it (`ui.key` on `Prompt`, F-51, F-55; D-25).
- **R-PNL-2** The list holds every session `/resume` can list, in all folders (D-21). Its first line says where you are: the current folder and chat. Each group has a header: cursor, `▾`/`▸`, the group's marker (R-CLR-2), name, session count. Ungrouped last.
- **R-PNL-3** An expanded group lists its sessions newest first: number (R-PNL-4), mark (`◆` this chat, `↗` another folder), title, branch, relative last-active time.
- **R-PNL-4** Keys: `↑`/`↓` move a `❯` cursor, and the list scrolls with it; `Enter` opens or closes a group (while the search is empty; searching, every group is shown open and Enter on a header does nothing, S-9 review 2026-12-09), or resumes a chat; `←`/`→` collapse/expand while the search is empty; `Tab` jumps to the next group; `1`–`9` and `0` (10th) pick a chat **within the cursor's group** while the search is empty (D-26); `Esc` closes the list and hands the keys back to the prompt.
- **R-PNL-5** On open, only the group holding the current chat is expanded, and the cursor is on the current chat (D-27). Collapse state lasts while the list is open; it isn't stored.
- **R-PNL-6** **Enter on a session from the current project** resumes it in place (`$.session.load({ id })`, F-12).
- **R-PNL-7** **Sessions from other projects** are shown with `↗`. `$.session.load` refuses them (F-64), so Enter shows their resume command: `cd '<folder>' && claude --resume <id>`.
- **R-PNL-8** While Claude is responding or a dialog is open, Enter on a session explains that resuming waits until the turn ends. It doesn't fail silently.
- **R-PNL-9** Search (D-28, D-29): the prompt box's draft is the search text, so every editing key is Claude Code's own (F-58). While the list is open the draft is painted (bold, accent color) and mirrored in a framed search field with its caret, above the list. It filters by title, group name, folder and branch, ignoring case; no match shows one line saying so. With text in the search, `←`/`→` move the caret and digits are typed. `Esc` and a resume clear the search text from the prompt. Space types a space (F-56).
- **R-PNL-10** Empty state (no groups): one line explaining `/groups new`, `/groups rule` and `/groups add`.
- **R-PNL-11** Way back (D-22): after a resume from the list, a notice says how to go back; the list's first row is "↩ Back to the previous session"; `/groups back` returns directly (the load starts after the command's hook has returned, F-57).
- **R-PNL-12** Marking and moving several chats (D-42): `Ctrl+X M` and `Shift+↑↓` mark chats, kept across searches; `Ctrl+X X` puts the marked chats (or the one under the cursor) in a group by hand, takes them out of their groups (back to their rules), or makes a new group for them, named in the prompt box; `Esc` unmarks before it closes.
- **R-PNL-13** Actions bar (D-43, D-45): with the search empty, Space shows the actions for where the cursor is, at the foot of the band: on a chat M mark, X group, N new group; on a group's header C color, R rename, D delete group; on Ungrouped's, none. The bar stays while its keys, moving and the pickers are used; Space or Esc hide it, and a search hides it (while searching, Space types).
- **R-PNL-14** Delete a group from the list (D-44, D-45): D (or `Ctrl+X D`) on a group's header asks at the foot of the band, and D again or Enter deletes the group (R-GRP-3). Chats leave groups only from X's picker. Ungrouped and chats themselves are never deleted.
- **R-PNL-15** Change a group from the list (D-45): on its header, C picks its color from `/color`'s palette (R-GRP-4) and R renames it, the new name typed in the prompt box (R-GRP-1).

### 4.6 Management commands
| Command | Rule |
|---|---|
| `/groups new <name> [<color>]` | R-GRP-1, R-GRP-4, R-CLR-1 (no color: `default`) |
| `/groups rule <group> folder\|branch\|name <pattern>` | R-RULE-1, R-RULE-2, R-RULE-9 |
| `/groups rules [<group>]` | Lists rules with their index |
| `/groups unrule <group> <index>` | Removes one rule |
| `/groups add <group>` | R-RULE-8: puts the current chat in the group |
| `/groups unassign` | R-RULE-8: hands the current chat back to the rules |
| `/groups back` | R-PNL-11 |
| `/groups color <group> <color>` | R-CLR-1 |
| `/groups rename <group> <new-name>` | R-GRP-1 |
| `/groups move <group> up\|down` | R-GRP-2 |
| `/groups delete <group>` | R-GRP-3 (asks for confirmation) |

- **R-CMD-1** Invalid input gets a one-line error saying what was wrong and an example of correct use.
- A group name with spaces goes in quotes, double or single (`/groups rule "Mobile app" name fix*`); a rule's pattern is the rest of the line. `delete` asks in Claude Code's own question dialog (`$.ui.ask`); only "Delete" deletes. `/groups` with no arguments opens the list (R-PNL-1) and writes nothing in the transcript. Command text is shown to the person only, never sent to the model (owner, 2026-12-08).

### 4.7 Settings
- **R-SET-1** `marker_style`: `symbols` (default) or `emoji` (D-20, D-30). Read from the module's options (U-8).
- Title labels in `/resume` (former §4.7, R-LBL-*) were dropped by D-33.

## 5. Architecture

The plugin is the repo's `plugin/` folder (D-46); paths below are relative to it.

| Part | Path | Responsibility |
|---|---|---|
| Manifest | `.claude-plugin/plugin.json` | Metadata, `userConfig.marker_style` |
| Module entry | `hooks/register.tsx` | Wiring only: events → domain → UI. The only file that touches `$` (D-52) |
| Host | `hooks/host.ts` | Types only: what the plugin asks of Claude Code; `register.tsx` makes it |
| Session reader | `hooks/sessions/` | **Only** code that knows Claude Code's file format (R-SES-*) |
| Rules engine | `hooks/rules/` | Pure functions: match sessions to groups (R-RULE-*) |
| Store | `hooks/store/` | Groups, rules, manual assignments and the way-back pointer in `$.store` (R-GRP-*, R-RULE-8, R-PNL-11) |
| List | `hooks/ui/` | Band rendering, prompt keys and search mirroring (R-PNL-*, R-CLR-*) |
| Commands | `hooks/commands/` | `/groups` parsing (§4.6) |
| State contract | `types/index.d.ts` | Types of every stored value |

Dependency direction: `ui`, `commands` → `rules`, `store`, `sessions`. `rules` depends on nothing. Checked by S-4.

## 6. Privacy statement (for the README)

> Session Groups runs entirely on your machine. It reads **metadata only** from Claude Code's local session files: session ID, folder, git branch, title and last-modified time. It never reads what you or Claude wrote. While its list is open, it reads what you type in the prompt box to search, and clears it when the list closes. It stores only your group names, colors, rules, the chats you assigned by hand (by session ID) and the last chat you left, in Claude Code's storage for this plugin. It never changes your sessions or their titles. It makes no network requests.

## 7. Non-functional
- **R-PERF-1** A key at the prompt while the list is open is answered within Claude Code's 50 ms key budget (F-51) at p95.
- **R-PERF-2** The list opens in < 1.5 s with 1,000 sessions (spike: 36 sessions in 51–65 ms).
- **R-PERF-3** Session metadata reads use partial reads (`offset`/`length`) where possible, not whole files.

## 8. Risks

| ID | Risk | L | I | Mitigation |
|---|---|---|---|---|
| R-1 | Session-file format changes | H | M | One reader module; fallbacks; S-6 drift test |
| R-2 | Reviewers flag reading session files | M | H | Metadata only; S-5 privacy test; §6 statement |
| R-3 | Directory treats hooks-module plugins differently, or plugin UI stays "early access" | **L** (was M) | H | F-25: the directory lists mods. The list uses the band above the prompt, not a pane (D-23); confirm with portal validation in P5 |
| R-8 | Listing appears on surfaces where the plugin does nothing (chat, Cowork) and confuses users | M | M | README states "Claude Code terminal only" up front (F-37); the list explains itself if opened elsewhere |
| R-9 | Reviewer reads "reads session files" as handling personal data | M | M | Honest data-handling answers (F-33): metadata only, stored nowhere but plugin storage, kept until uninstall |
| R-4 | ~~Hook-set titles behave differently from `/rename` in `/resume`~~ | — | — | Retired: no title changes (D-33) |
| R-5 | Slow with large histories | M | M | Partial reads; S-8 |
| R-6 | Slug chosen badly | L | H | Confirm D-10 before P5 |
| R-7 | ~~Users dislike title changes~~ | — | — | Retired: no title changes (D-33) |
| R-10 | Claude Code changes the prompt-key, band or prompt-edit API (`ui.key`, `AbovePrompt`, `prompt.edit`) | M | H | Spike-verified on 2.1.337; UI tests (S-3, S-7); state the minimum version in the README |
| R-11 | One bad element skips the whole list silently (F-63) | M | M | A UI test that mounts the list in every state (S-3, from P2) |

## 9. v2 backlog
Status-line badge · list actions for group management · search across all projects' content-free metadata · export/import of groups · desktop surface · native Windows.

## 10. Open questions
Tracked as `U-*` in [PLATFORM-FACTS.md §3](PLATFORM-FACTS.md#3-unverified-to-check-in-p1) and `Q-*` in [DECISIONS.md](DECISIONS.md#open-questions).
