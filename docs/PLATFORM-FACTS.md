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

## 2b. Plugin directory (submission)

Source: https://claude.com/docs/directory/publish and linked pages `plugins/pre-submission-checklist`, `plugins/submit`, `plugins/platform-support`, `directory/submission-status` (read 2026-12-03). Not yet read: the Software Directory Policy and Terms on support.claude.com, and the manifest reference (P5 task).

| ID | Fact | Status |
|---|---|---|
| F-25 | **The directory lists mods**: "code a plugin names under `modules` in `hooks/hooks.json`, for Claude Code" (answers U-11) | DOCUMENTED (platform-support) |
| F-26 | Submission kinds: plugin bundle or MCP connector. Bundle components: skills, commands, agents, hooks, MCP servers, LSP servers, output styles, themes, `settings` | DOCUMENTED |
| F-27 | Blocks: no `plugin.json`; README missing or under 40 words; no `LICENSE` file or `license` field; invalid `hooks.json`; paths with `..`; symlinks, submodules, LFS; reserved words in the name (`claude`, `anthropic`, `official`, `plugin`, `mcp`, `test`); a name already taken | DOCUMENTED (checklist) |
| F-28 | **Held for a reviewer:** minified or packed code the scanner can't read; lockfile installs; files over 256 KiB (non-image/font); more than 512 files in the plugin folder; binaries other than PNG, JPEG, GIF, WebP, SVG or fonts | DOCUMENTED (checklist) |
| F-29 | Warnings: missing `description`, `author` or `version`; uppercase in `name`; listing `hooks/hooks.json` in `plugin.json`'s `hooks` field (it loads automatically) | DOCUMENTED (checklist) |
| F-30 | Name: lowercase letters, digits, hyphens, ≤ 64 chars, starts and ends with a letter or digit. `displayName` and `author.name` must not be confusable with existing plugins, publishers or brands | DOCUMENTED |
| F-31 | Security scan after submission and on every new commit of the tracked branch or tag. It looks for undisclosed behavior ("sending data elsewhere, running hidden code, or changing Claude's permission settings"). A first submission that fails is rejected | DOCUMENTED |
| F-32 | A person reviews each new listing and, by default, each new version. Review time isn't fixed. One appeal per decision | DOCUMENTED |
| F-33 | "Describe in the README everything the plugin runs, sends, or fetches." Submission asks whether the plugin reads or stores personal data, sends data elsewhere, how long it keeps data, and whether it's meant for under-18s | DOCUMENTED |
| F-34 | Source is a public github.com repo (private allowed for validation). The plugin can live in a subfolder. Repo and folder can't change after submission; the tracked branch or tag can | DOCUMENTED |
| F-35 | Repo hygiene: no `.DS_Store`, `Thumbs.db`, `desktop.ini`, `__MACOSX`; names valid on Windows and macOS; no `export-ignore`/`export-subst` in `.gitattributes`; archive < 50 MiB | DOCUMENTED |
| F-36 | If `plugin.json` sets `version`, raise it with every release. Updates: merge to the tracked branch; the listing keeps the last published version while a new one is held | DOCUMENTED |
| F-37 | One listing is shared across claude.ai chat, desktop, mobile, Cowork and Claude Code. Hooks load in Cowork and Claude Code; mods are "for Claude Code". **No way to declare terminal-only**; the portal shows supported surfaces from the components | DOCUMENTED |
| F-38 | Local check: `claude plugin validate ./your-plugin` runs the same kind of validation as the portal's "Validate" | DOCUMENTED |

## 2c. Learned from `claude plugin validate` (P1 spike, 2026-12-03)

| ID | Fact | Status | Evidence |
|---|---|---|---|
| F-39 | A hooks module may pass `$` only to functions declared **at the top level of the file** (function declarations or a `const` bound to one) or imported. Helpers defined inside `register` that take `$` fail validation | VERIFIED | Validator error on the first spike draft |
| F-40 | Directory icon: square PNG or JPEG, 512–2048 px, < 2 MB, at `.claude-plugin/icon.png`, `assets/icon.png` or `icon` in `plugin.json`. SVG/WebP not accepted. **The icon is taken only the first time the plugin is saved or submitted in the portal; later changes don't update it** | VERIFIED (validator text) | `claude plugin validate` ICON_MISSING message |
| F-41 | For a plugin with a hooks module, local validation applies none of the directory's module rules: "passing here does not mean the directory accepts the plugin". The portal's own validation applies them | VERIFIED (validator text) | `claude plugin validate` notes |
| F-42 | `claude plugin validate --profile directory` fails on problems the directory would refuse (README, LICENSE…) | VERIFIED (validator text) | same |
| F-43 | The validator lists each hook, every `$` call (and through which helper), and flags `classic.*` hooks as **gating hooks without `.catch`**: if one throws it is skipped. Production hooks should add `.catch` | VERIFIED | Spike validation report |
| F-44 | `$`, `on` and `next` are reserved names in a hooks module: declaring a variable with one of them fails validation ("declared again (shadowed)") | VERIFIED | Validator error on the spike |

## 2d. Where a plugin can draw (mod API types, 2.1.333)

| ID | Fact | Status | Evidence |
|---|---|---|---|
| F-45 | **A pane's position is chosen by Claude Code, not the plugin:** docked beside the transcript in the fullscreen layout from 110 columns, otherwise inline above the prompt. `rows` sets its height when inline; the dock ignores it. `command.run` receives `presentation.isFullscreen` and the width | VERIFIED (types) | `CommandPresentation`, `PaneOpenArgs.rows`, `UiOpenResult` docs |
| F-46 | `$.ui.place({ id })` places a row at the end of the transcript that **scrolls with the conversation**, drawn by `ui.render` on `Placed`. Display only: the model and the transcript file never read it, and `--resume` doesn't bring it back | VERIFIED (types) | `$.ui.place` doc |
| F-47 | The `AbovePrompt` band draws rows above the prompt with its own scroll window (`maxRows`, `bodyRows`); it can be focused and scrolled | VERIFIED (types) | Band render props doc |
| F-48 | Render components a plugin can hook include `CommandOutput`, `CommandRow`, `Ask`, `Placeholder`, `Welcome`, `StatusLine`, `Placed`, `AbovePrompt`, `Pane`, `Backdrop`, `ToolUse` (full list: `RenderComponent`). None is the `/resume` picker | VERIFIED (types) | `RenderComponent` union |
| F-49 | `Text`'s `color` takes a theme key or any color string (a name like `"red"`, or hex) | VERIFIED (types) | `Color` type |
| F-51 | `ui.key` fires for a key pressed **at the prompt** (`component: 'Prompt'`), in a pane or in the band, before anything on screen handles it; a hook that answers `{}` without `next` takes the key. Keys arrive as `up`, `down`, `left`, `right`, `return`, `tab`, `backspace`, `escape`… or the typed character, with `ctrl`/`shift`/`meta`. Not raised for Ctrl+C/D/Z, chords, pastes, or under Claude Code's own dialogs/menus/search. Unanswered in 50 ms the key goes on | VERIFIED (types) | `ui.key`, `UiKeyInput`, `ClientKeyEvent` docs |
| F-52 | Only `Pane` and `AbovePrompt` keep a focus ring (Tab, arrows, click). A row placed in the transcript (`$.ui.place`) has no keyboard focus; its Buttons work by mouse | VERIFIED (types + owner test) | `UiFocusComponent`; owner could click but not key through `here` |
| F-53 | Asking for focus is not reliable: `$.ui.open({ focus: true })` then `$.ui.focus` answered once `{"deny":"the focus moved meanwhile"}` and once `{}`; the owner still had to click the pane. The band is focused only by click or Ctrl+X Tab | VERIFIED (spike) | U-15 findings 2026-12-05 |
| F-54 | Owner's terminal: fullscreen layout, 213 columns, so a pane docks beside the transcript (confirms F-45) | VERIFIED (spike) | U-6 findings: `fullscreen: true, columns: 213` |
| F-50 | Inside a module, `$.session.id()`, `$.session.cwd()` and `$.session.info()` (`transcriptPath`, `configRoot`, `platform`) are available; `Input` has `onInput` (each change) and `onSubmit` | VERIFIED (types + spike) | Types; spike header and search |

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
| U-11 | ~~Does the directory accept third-party hooks-module plugins with panes?~~ **Answered by F-25**: mods are listed. Panes specifically aren't mentioned; confirm at the P5 portal validation | Owner supplied the docs link 2026-12-03 |
