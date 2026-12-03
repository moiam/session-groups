# Platform Facts

What Claude Code really does, with the evidence. **Agents MUST use this file instead of memory** for any claim about Claude Code. Add facts as they are verified; never delete one. Mark it *Superseded by F-xx* instead.

**Status values**
- `VERIFIED`: checked on a real installation (command or file given).
- `DOCUMENTED`: stated in official docs (URL given), not yet tested here.
- `UNVERIFIED`: believed but not checked. Listed in §3 for the P1 spike.

Versions: Claude Code 2.1.335 (CLI), mod API types from 2.1.333 bundle, macOS 26.5.2. Checked 2026-12-03.

## 1. Sessions and resume

| ID | Fact | Status | Evidence |
|---|---|---|---|
| F-1 | Each session is one append-only JSONL file: `~/.claude/projects/<encoded-folder>/<session-id>.jsonl` | VERIFIED | `ls ~/.claude/projects/*/` |
| F-2 | Metadata record types include `ai-title` (`aiTitle`), `custom-title` (from `/rename`), `agent-color` (from `/color`), `agent-name`, `last-prompt`. Message records carry `cwd`, `gitBranch`, `isSidechain`, `sessionId`, `timestamp`. 20+ record types exist; the format is undocumented. | VERIFIED | Count of `type` values across transcripts; field names from the 2.1.335 binary |
| F-3 | Running sessions are listed in `~/.claude/sessions/<pid>.json` (sessionId, cwd, name, status) | VERIFIED | `cat ~/.claude/sessions/*.json` |
| F-4 | `~/.claude/history.jsonl` lines: `display`, `pastedContents`, `project`, `sessionId`, `timestamp` | VERIFIED | First line's keys |
| F-5 | Built-ins: `/rename`, `/color`, `/resume`; CLI `--resume <id>`, `-c`, `--fork-session` | VERIFIED | `claude --help`; binary strings |
| F-10 | `/resume` row label: user-set name, else AI title, else summary, else a prompt. Keys: search by typing, `Ctrl+A` all projects, `Ctrl+B` current branch, `Ctrl+W` worktrees, `Ctrl+R` rename, `Space` preview. Default scope: current worktree. | DOCUMENTED | https://code.claude.com/docs/en/sessions |
| F-12 | `$.session.load({ id })` resumes "a saved one of this project". Rejects during a turn, under a dialog, outside the terminal. | VERIFIED (types) | Mod API types: `SessionLoadInput`, `$.session.load` doc |

## 2. Hooks, titles, plugins

| ID | Fact | Status | Evidence |
|---|---|---|---|
| F-6 | `hookSpecificOutput.sessionTitle` on `SessionStart` "Sets the session title, with the same effect as `/rename`" for `source` `startup`, `resume`, `fork`; on `UserPromptSubmit` it also sets the title | DOCUMENTED + in types | https://code.claude.com/docs/en/hooks; mod API `ClassicResult` doc lists `sessionTitle` (UserPromptSubmit, SessionStart) |
| F-7 | Hook input `session_title` is present only for a custom title (`--name`, `/rename`, a hook's `sessionTitle`, SDK). Generated titles are not custom. | DOCUMENTED | hooks docs |
| F-8 | A plugin's `sessionTitle` is ignored if the plugin finishes installing after SessionStart hooks ran | DOCUMENTED | hooks docs |
| F-9 | SessionStart stdin: `session_id`, `transcript_path`, `cwd`, `hook_event_name`, `source` (`startup`, `resume`, `clear`, `compact`, `fork`), `model`, `session_title` (when custom) | DOCUMENTED | hooks docs |
| F-11 | Plugin UI surfaces: `ui.render` on `Pane`, `AbovePrompt`, `BesidePrompt`, `Backdrop`, `ToolUse`, `ContextMenu`; plus `$.ui.status`, `$.ui.toast`, `$.theme.set`. **No surface for the `/resume` picker.** | VERIFIED (types + guide) | Mod API types; plugin-authoring guide |
| F-13 | Terminal UI elements: `Box`, `Text`, `Button`, `Select`, `Input`, `Link` | VERIFIED (types) | Mod API element table |
| F-14 | A pane the user opens is placed at any width; one opened unasked needs ≥ 144 columns (or 110) | DOCUMENTED (guide) | plugin-authoring guide |
| F-15 | `$.store` persists across sessions; `$.state` lasts one session; module variables reset on reload | DOCUMENTED (guide) | plugin-authoring guide |
| F-16 | One `hooks/hooks.json` can hold classic `hooks` and `modules` together | VERIFIED | `plugins/code-modernization/hooks/hooks.json` (official marketplace) |
| F-17 | Official plugins built as hooks modules: `claude-security`, `code-modernization`, `theme-examples`. `code-modernization`'s pane is described as "early access". | VERIFIED | Official marketplace folder |
| F-18 | Plugin env vars: `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`, `CLAUDE_PLUGIN_OPTION_*` | VERIFIED (binary) | Strings in the 2.1.335 binary |
| F-19 | `claude plugin` subcommands include `init`, `validate`, `test`, `tag`, `eval`, `details` | VERIFIED | `claude plugin --help` |
| F-20 | Official plugins: `.claude-plugin/plugin.json`, `README.md`, `LICENSE`; commands in `skills/<name>/SKILL.md` or `commands/`; classic hooks run through `sh` | VERIFIED | Official marketplace (57 plugins) |
| F-21 | Third-party plugins are submitted at claude.ai/directory/manage. The `name` is an immutable slug; use `displayName` for labels. | DOCUMENTED | Official marketplace `README.md` |
| F-22 | No documented way for a hook or plugin to set the session color. `/resume` docs don't mention color. | DOCUMENTED (absence) | hooks and sessions docs |
| F-23 | Hooks modules receive every classic hook event as `classic.<Event>` with the full stdin input, and can answer with the classic output fields (incl. `sessionTitle`) | VERIFIED (types) | Mod API `ClassicEventName`, `ClassicEventOf`, `ClassicResult` docs |
| F-24 | `$.fs.read({ path, as, offset?, length? })` supports partial reads; `$.fs.list`, `$.fs.stat` exist | VERIFIED (types) | Mod API `fs.read` args |

## 3. Unverified: to check in P1

| ID | Question | How to check |
|---|---|---|
| U-1 | Does a hook-set `sessionTitle` show in `/resume` and survive a restart? | Spike sets a title; restart; open `/resume` |
| U-2 | Does `/resume` search match label text (group name), and does the emoji render? | Type the group name in `/resume` |
| U-3 | Does a hook's `sessionTitle` replace an existing `/rename` title? | `/rename foo`, then trigger the hook |
| U-4 | Can a mod's `$.fs` read `~/.claude/projects/**`? Permission prompts? Speed on large files with partial reads? | Spike reads metadata from all local sessions and times it |
| U-5 | `$.session.load({ id })` from a pane: same-project id resumes; other-project id rejects with what error? | Spike buttons for both cases |
| U-6 | Pane in terminal: keyboard navigation, collapsible headers with `Select`/`Button`, focus behavior | Spike pane with two fake groups |
| U-7 | `$.command.register` passes arguments (for subcommands)? Does `groups` clash with anything? | Spike `/groups a b` echoes args |
| U-8 | How a module reads `userConfig` values | Spike option `label_titles` |
| U-9 | When does the auto-generated title appear relative to the second `UserPromptSubmit`? | Spike logs `session_title` and reads the `ai-title` record (metadata only) |
| U-10 | Exact values `/color` accepts | Run `/color` with no args or read its help |
| U-11 | Does the directory accept third-party hooks-module plugins with panes? | **Owner** checks claude.ai/directory/manage guidance |
