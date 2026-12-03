# Session Groups: Specification

| | |
|---|---|
| **Status** | Draft v0.2 (approved direction, P1 spike pending) |
| **Plugin slug** | `session-groups` (proposed, D-10) |
| **Display name** | Session Groups |
| **Target** | Claude Code in the terminal (designed on 2.1.335, macOS) |
| **Distribution** | Anthropic plugin directory, claude.ai/directory/manage |

Every behavior below has a rule ID (`R-…`). Tests name the rule they check (HARNESS.md §3). Words in `MUST` / `MUST NOT` are hard requirements.

---

## 1. Summary

A Claude Code plugin that sorts terminal chat sessions into **named, color-coded groups**, like Chrome tab groups. Groups fill **automatically from rules** (project folder, git branch, session name) and cover **all projects**. The `/groups` command opens a **panel beside the chat** with group headers that collapse and expand, and **Enter resumes** the selected session. Sessions are also **labeled in their titles** (`🔵 Backend · …`), so groups are visible in Claude Code's built-in `/resume` list as well.

## 2. Goals and non-goals

### Goals (v1)
- G1: Create, rename, recolor, reorder and delete named groups.
- G2: Assign sessions to groups automatically with rules, including past sessions.
- G3: A grouped resume panel: headers, collapse/expand (remembered), keyboard navigation, Enter to resume.
- G4: Labels in session titles so groups show in the built-in `/resume`.
- G5: Pass Anthropic's automated and human directory review on the first submission.

### Non-goals (v1)
- Changing the built-in `/resume` picker. Claude Code offers no extension point for it (F-11).
- Replacing or overriding `/resume`.
- Setting `/color` automatically. There's no documented way (F-22).
- Adding a session to a group outside rules. A `name` rule covers it (R-RULE-7).
- Status-line badge, sync, export (v2 backlog, §9).
- Network access, accounts, telemetry. Native Windows.

## 3. Constraints

| ID | Constraint | Source |
|---|---|---|
| C-1 | Standard bundle: `.claude-plugin/plugin.json`, `README.md`, `LICENSE`, component folders | F-20 |
| C-2 | Slug can't change after publishing; `displayName` for labels | F-21 |
| C-3 | Local only: no network, MCP server, credentials | Owner (D-01) |
| C-4 | Read Claude Code's files as metadata only; never write them | D-06 |
| C-5 | Built as a Claude Code hooks module (TypeScript) with a panel | D-14 |
| C-6 | Terminal surface only in v1 | D-02 |
| C-7 | Plugin source stays readable: no minified or bundled output in the plugin folder | F-28 |
| C-8 | No lockfile or package install inside the plugin folder; dev tooling (if any) lives outside it | F-28 |
| C-9 | Plugin folder: ≤ 512 files, each non-image file < 256 KiB, no symlinks, no `..` paths | F-27, F-28 |
| C-10 | README ≥ 40 words and describes everything the plugin reads, runs, sends or fetches | F-27, F-33 |
| C-11 | Every behavior the security scan could notice (reading session files, changing titles) is disclosed in the README | F-31 |

## 4. Behavior

### 4.1 Groups
- **R-GRP-1** A group has a name (1–40 characters, no tabs or newlines, unique ignoring case), a color from the palette (R-CLR-1), a collapsed/expanded state, and a position.
- **R-GRP-2** Group position sets display order and rule priority.
- **R-GRP-3** Deleting a group deletes its rules. Sessions are never touched.
- **R-GRP-4** A new group starts expanded and is placed last.

### 4.2 Rules
- **R-RULE-1** Rule types: `folder` (the session's working folder), `branch` (its git branch), `name` (its title without our label, R-LBL-1).
- **R-RULE-2** Patterns are globs: `*` any run of characters, `?` one character. A leading `~` expands to the home folder. `folder` and `branch` match case-sensitively, `name` ignoring case.
- **R-RULE-3** Matching: groups in position order, rules within a group in their order. **The first match wins.**
- **R-RULE-4** A session matching no rule is **Ungrouped**, always shown last.
- **R-RULE-5** Membership is computed each time it's needed, never stored per session, so rules apply to past sessions too.
- **R-RULE-6** A session with no folder or branch data can match only `name` rules.
- **R-RULE-7** To group one specific session: `/rename` it, then add a `name` rule.

### 4.3 Colors
- **R-CLR-1** Palette: 🔴 red, 🟠 orange, 🟡 yellow, 🟢 green, 🔵 blue, 🟣 purple. ⚪ is reserved for Ungrouped.
- **R-CLR-2** The palette is one constant. Its names should match `/color`'s values (U-10).

### 4.4 Session data (read-only)
- **R-SES-1** Source: `${CLAUDE_CONFIG_DIR:-~/.claude}/projects/*/*.jsonl`, read only by `hooks/sessions/`.
- **R-SES-2** Fields and fallbacks:

  | Field | Source | Fallback |
  |---|---|---|
  | Session ID | File name | (required) |
  | Folder | `cwd` of the first record that has one | Decoded project folder name |
  | Branch | `gitBranch` of the first record that has one | none |
  | Title | Last `custom-title`, else last `ai-title` | First 8 characters of the ID |
  | Last active | File modification time | (always present) |

- **R-SES-3** MUST NOT read, keep, log or show message text, tool input or output, attachments, file snapshots, cost or account records. Lines are filtered by record type before parsing.
- **R-SES-4** Background agent sessions (`isSidechain`) and sessions with no conversation are skipped.
- **R-SES-5** An unknown record type or a malformed line is skipped, never fatal.

### 4.5 The `/groups` panel
- **R-PNL-1** `/groups` with no arguments opens the panel (Pane) beside the chat.
- **R-PNL-2** Each group shows a header: `▾`/`▸`, color emoji, name, session count. Ungrouped (⚪) last.
- **R-PNL-3** An expanded group lists its sessions newest first: title, branch, relative last-active time.
- **R-PNL-4** Keys: `↑`/`↓` move; `Space` collapses or expands the group under the cursor; `Enter` acts on the selected row; `/` searches; `Esc` closes search or the panel.
- **R-PNL-5** Collapse state persists across sessions (`$.store`).
- **R-PNL-6** **Enter on a session from the current project** resumes it in place (`$.session.load({ id })`, F-12).
- **R-PNL-7** **Sessions from other projects** are shown with `↗`. Enter shows their resume command: `cd '<folder>' && claude --resume <id>`.
- **R-PNL-8** While Claude is responding or a dialog is open, Enter on a session explains that resuming waits until the turn ends. It doesn't fail silently.
- **R-PNL-9** Search filters by session title, group name and folder, case-insensitive.
- **R-PNL-10** Empty state (no groups): one line explaining `/groups new` and `/groups rule`.

### 4.6 Management commands
| Command | Rule |
|---|---|
| `/groups new <name> <color>` | R-GRP-1, R-GRP-4 |
| `/groups rule <group> folder\|branch\|name <pattern>` | R-RULE-1, R-RULE-2 |
| `/groups rules [<group>]` | Lists rules with their index |
| `/groups unrule <group> <index>` | Removes one rule |
| `/groups color <group> <color>` | R-CLR-1 |
| `/groups rename <group> <new-name>` | R-GRP-1 |
| `/groups move <group> up\|down` | R-GRP-2 |
| `/groups delete <group>` | R-GRP-3 (asks for confirmation) |

- **R-CMD-1** Invalid input gets a one-line error saying what was wrong and an example of correct use.

### 4.7 Title labels (visible in `/resume`)
- **R-LBL-1** Label format: `<emoji> <Group> · <title>`. The label is the part up to and including ` · `.
- **R-LBL-2** MUST NOT remove or change the user's own text. Only our label is added, replaced or removed.
- **R-LBL-3** Idempotent: a label is never added twice.
- **R-LBL-4** When a session's group changes, its label changes; when it becomes Ungrouped, the label is removed.
- **R-LBL-5** Labels are applied through `sessionTitle` on `classic.SessionStart` (sources `startup`, `resume`, `fork`) and `classic.UserPromptSubmit` (F-6).
- **R-LBL-6** A session with a user-set title is labeled at once. A new session without one is labeled once its auto-generated title exists, on a later prompt, so labels never hide the generated title. The title then stays fixed (documented in the README).
- **R-LBL-7** Setting `label_titles` (default on). When off, our labels are removed on the next prompt or resume.
- **R-LBL-8** Past sessions get labels only when next resumed or used. The panel shows all sessions immediately.

## 5. Architecture

| Part | Path | Responsibility |
|---|---|---|
| Manifest | `.claude-plugin/plugin.json` | Metadata, `userConfig.label_titles` |
| Module entry | `hooks/register.tsx` | Wiring only: events → domain → UI |
| Session reader | `hooks/sessions/` | **Only** code that knows Claude Code's file format (R-SES-*) |
| Rules engine | `hooks/rules/` | Pure functions: match sessions to groups (R-RULE-*) |
| Store | `hooks/store/` | Groups, rules and collapse state in `$.store` (R-GRP-*, R-PNL-5) |
| Panel | `hooks/ui/` | Pane rendering and keys (R-PNL-*) |
| Labels | `hooks/labels/` | Title label logic (R-LBL-*) |
| Commands | `hooks/commands/` | `/groups` parsing (§4.6) |
| State contract | `types/index.d.ts` | Types of every stored value |

Dependency direction: `ui`, `labels`, `commands` → `rules`, `store`, `sessions`. `rules` depends on nothing. Checked by S-4.

## 6. Privacy statement (for the README)

> Session Groups runs entirely on your machine. It reads **metadata only** from Claude Code's local session files: session ID, folder, git branch, title and last-modified time. It never reads what you or Claude wrote. It stores only your group names, colors, rules and collapse state, in Claude Code's storage for this plugin. It changes session titles only by adding a group label in front (you can turn this off). It makes no network requests.

## 7. Non-functional
- **R-PERF-1** Label hooks: < 100 ms at p95.
- **R-PERF-2** Panel opens in < 1.5 s with 1,000 sessions.
- **R-PERF-3** Session metadata reads use partial reads (`offset`/`length`) where possible, not whole files.

## 8. Risks

| ID | Risk | L | I | Mitigation |
|---|---|---|---|---|
| R-1 | Session-file format changes | H | M | One reader module; fallbacks; S-6 drift test |
| R-2 | Reviewers flag reading session files | M | H | Metadata only; S-5 privacy test; §6 statement |
| R-3 | Directory treats hooks-module plugins differently, or panels stay "early access" | **L** (was M) | H | F-25: the directory lists mods. Residual: panes not named explicitly; confirm with portal validation in P5 |
| R-8 | Listing appears on surfaces where the plugin does nothing (chat, Cowork) and confuses users | M | M | README states "Claude Code terminal only" up front (F-37); the panel explains itself if opened elsewhere |
| R-9 | Reviewer reads "reads session files" as handling personal data | M | M | Honest data-handling answers (F-33): metadata only, stored nowhere but plugin storage, kept until uninstall |
| R-4 | Hook-set titles behave differently from `/rename` in `/resume` | M | M | Verified in P1 (U-1–U-3) |
| R-5 | Slow with large histories | M | M | Partial reads; S-8 |
| R-6 | Slug chosen badly | L | H | Confirm D-10 before P5 |
| R-7 | Users dislike title changes | M | M | Setting `label_titles`; clear README |

## 9. v2 backlog
Status-line badge · panel actions for group management · search across all projects' content-free metadata · export/import of groups · desktop surface · native Windows.

## 10. Open questions
Tracked as `U-*` in [PLATFORM-FACTS.md §3](PLATFORM-FACTS.md#3-unverified-to-check-in-p1) and `Q-*` in [DECISIONS.md](DECISIONS.md#open-questions).
