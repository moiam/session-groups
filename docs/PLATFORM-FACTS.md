# Platform Facts

What Claude Code really does, with the evidence. **Agents MUST use this file instead of memory** for any claim about Claude Code. Add facts as they are verified; never delete one. Mark it *Superseded by F-xx* instead.

**Status values**
- `VERIFIED`: checked on a real installation (command or file given).
- `DOCUMENTED`: stated in official docs (URL given), not yet tested here.
- `UNVERIFIED`: believed but not checked. Listed in §3 for the P1 spike.

Versions: Claude Code 2.1.335 (CLI), mod API types from 2.1.333 bundle, macOS 26.5.2. Checked 2026-12-03. P1 spike facts (F-55 to F-68): CLI 2.1.337, types from the 2.1.336 bundle, 2026-12-06.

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
| F-51 | `ui.key` fires for a key pressed **at the prompt** (`component: 'Prompt'`), in a pane or in the band, before anything on screen handles it; a hook that answers `{}` without `next` takes the key. Keys arrive as `up`, `down`, `left`, `right`, `return`, `tab`, `backspace`, `escape`… or the typed character, with `ctrl`/`shift`/`meta`. Not raised for Ctrl+C/D/Z, chords, pastes, or under Claude Code's own dialogs/menus/search. Unanswered in 50 ms the key goes on | VERIFIED (types + owner test, see F-55) | `ui.key`, `UiKeyInput`, `ClientKeyEvent` docs |
| F-52 | Only `Pane` and `AbovePrompt` keep a focus ring (Tab, arrows, click). A row placed in the transcript (`$.ui.place`) has no keyboard focus; its Buttons work by mouse | VERIFIED (types + owner test) | `UiFocusComponent`; owner could click but not key through `here` |
| F-53 | Asking for focus is not reliable: `$.ui.open({ focus: true })` then `$.ui.focus` answered once `{"deny":"the focus moved meanwhile"}` and once `{}`; the owner still had to click the pane. The band is focused only by click or Ctrl+X Tab | VERIFIED (spike) | U-15 findings 2026-12-05 |
| F-54 | Owner's terminal: fullscreen layout, 213 columns, so a pane docks beside the transcript (confirms F-45) | VERIFIED (spike) | U-6 findings: `fullscreen: true, columns: 213` |
| F-55 | A list in the `AbovePrompt` band driven by `ui.key` on `Prompt` works from the keyboard the moment it opens, with no click: ↑↓ move a cursor, ←→/Enter collapse and expand, number keys pick, typed characters reach the hook (search), Esc hands the keys back to the prompt, and `$.ui.scroll({ in: <band requestId>, to: { key } })` keeps the cursor row in view in a long list | VERIFIED (owner test, 2.1.337) | Owner walkthrough of spike v3, 2026-12-06 |
| F-56 | The space bar arrives in `ui.key` as the **named key `space`**, not `" "`; a hook that only takes one-character keys lets it fall through to the prompt | VERIFIED (types + owner test) | `UiKeyInput` doc ("`escape` and `space` too"); owner saw spaces go to the chat in spike v3 |
| F-57 | `$.session.load` **rejects when called from a `command.run` hook**: `session.load: called from a command.run hook, it would swap the conversation that hook is holding`. The same call from a `ui.key` hook (Enter in the list) resumes. A command **can** swap once its hook has returned: a load started unawaited from the hook after `$.clock.sleep(300)` resumed (2/2). So `/groups back` can work directly | VERIFIED (owner test, 2.1.337) | `/groups-spike back` (rejected 4/4), Enter on the back row (loaded 2/2), `back now` deferred (loaded 2/2); U-12 findings 2026-12-06 |
| F-58 | The prompt box can serve as a plugin's search field: keys a `ui.key` hook passes on (characters, Space, Backspace, ←→, word jumps) are edited by Claude Code's own editor; `prompt.edit` (`await next(e)` gives the box after the edit) and `prompt.change` (undo, clear, fill) let the plugin mirror the text; `$.prompt.read()` right after `await next(e)` in `ui.key` already has the moved caret; `decorations` on the `prompt.edit` answer paint the draft; `$.prompt.fill({ text: '' })` clears it. The terminal box has **no text selection** of its own | VERIFIED (types + owner test, 2.1.337) | Spike v3.2, 2026-12-06: owner moved through the search text, saw it painted, Esc cleared it; U-17 caret synced after 20 keys; `PromptBox` doc ("No selection") |
| F-59 | Title records in a session file: `{"type":"ai-title","aiTitle":…}` (re-appended many times over a session) and `{"type":"custom-title","customTitle":…}`. In the owner's test the first `ai-title` was written **after** the second prompt, so a `UserPromptSubmit` hook saw no AI title at prompts 1 and 2 (partial answer to U-9) | VERIFIED (local metadata counts + spike, 2.1.337) | Record-type and key-name counts over 35 local files, no values read; U-9 findings 2026-12-06 |
| F-60 | `/resume` rows can't be drawn by a plugin: no render component covers them, so a label there is **plain text** (no color). A hook can set the title only from `classic.UserPromptSubmit` or `classic.SessionStart` (`sessionTitle`). No API or session record holds a session color a plugin could set | VERIFIED (types, 2.1.336) | Component list in `claude-code.d.ts`; `ClassicResultFields`; color-key count over local session files: none |
| F-61 | Colors that follow the person's theme are the `ThemeKey` names (`claude`, `suggestion`, `success`, `warning`, `error`, `autoAccept`, `planMode`, `bashBorder`, `permission`, `merged`, `ide`, …), accepted wherever a prop takes `Color` | VERIFIED (types, 2.1.336) | `ThemeKey`, `Color` in `claude-code.d.ts` |
| F-62 | `/color` accepts `red`, `blue`, `green`, `yellow`, `purple`, `orange`, `pink`, `cyan`, `default` (answers U-10) | VERIFIED (owner, 2.1.337) | `/color` usage line shown to the owner, 2026-12-06 |
| F-63 | Every `<Button>` in a drawn tree needs its own `key` (its address for `ui.press`); one without throws at render time and the **whole `ui.render` hook is skipped** (a dim transcript line: `ui.render hook skipped: threw Error: JSX element <Button> needs a key…`). Neither `claude plugin validate` nor `tsc` catches it: only a run or a `claude plugin test` UI test that mounts the tree. *Refined by F-74: a label or one-string child also serves as the address* | VERIFIED (spike v3.4 bug, 2.1.337) | Owner saw the line; the list drew nothing while rows existed, 2026-12-06 |
| F-64 | `$.session.load({ id })` from a key hook resumes a session of the **same project** (`loaded`); for another project's session it rejects with `HooksError`: `$.session.load: no session of that id is saved for this project` (answers U-5) | VERIFIED (spike + owner, 2.1.337) | U-5 findings 2026-12-03 and 2026-12-06; owner saw the `cd … && claude --resume …` line |
| F-65 | A mod's `$.fs` reads `~/.claude/projects/**` with **no permission prompt**; partial reads (64 KiB head, 256 KiB tail) of 36 sessions in 4 folders took 51–65 ms (about 6 MB read). The title was in the tail for 18 of 36 files; the rest need the fallback (R-SES-2) or a wider read (answers U-4) | VERIFIED (spike, 2.1.337) | U-4 findings 2026-12-06 (counts only) |
| F-66 | A pane opens (`isPlaced: true`) and draws collapsible headers with `Button`s, but takes keys only after a click or Ctrl+X Tab (F-53), and docks beside the transcript in fullscreen (F-54). Answers U-6; the band was chosen instead (D-23, D-25) | VERIFIED (spike + owner, 2.1.337) | U-6 findings; owner walkthrough 2026-12-05 |
| F-67 | `$.command.register({ name })` adds a slash command, and its `command.run` hook gets the text after the name as `e.args` (one string; the plugin splits it). Answers U-7 for arguments; whether the name `groups` clashes is checked by `claude plugin validate` when P2 registers it | VERIFIED (spike, 2.1.337) | `/groups-spike a b` echoed its args |
| F-68 | A module reads its `userConfig` values from the `options` argument of `register(on, options)`, defaults filled in (answers U-8) | VERIFIED (spike, 2.1.337) | Spike reads `marker_style` and `label_titles` defaults |
| F-50 | Inside a module, `$.session.id()`, `$.session.cwd()` and `$.session.info()` (`transcriptPath`, `configRoot`, `platform`) are available; `Input` has `onInput` (each change) and `onSubmit` | VERIFIED (types + spike) | Types; spike header and search |

## 2e. Learned in P2 (skeleton, 2026-12-06)

| ID | Fact | Status | Evidence |
|---|---|---|---|
| F-69 | Claude Code's API types are laid in `<plugin>/.claude-plugin/types/` (`claude-code/`, `claude-code-tools/`, `claude-code-mcp/`, a `tsconfig.json` with them as the only type root, and a `.gitignore`) **only when an interactive session loads the plugin from a folder it hot-reloads** (`--plugin-dir`, `CLAUDE_CODE_PLUGIN_DIRS`, the session's mods folder). `claude -p`, SDK hosts and installed plugins never write there. There is no command that lays them. A plugin with no `tsconfig.json` of its own is given one | VERIFIED (owner run, 2.1.337) + DOCUMENTED (plugin-authoring reference, 2.1.336) | Owner ran `claude --plugin-dir ~/Documents/session-groups`; the folder then held those files, first line `// Written by Claude Code 2.1.337.` |
| F-70 | `claude plugin validate` warns about a `CLAUDE.md` at the plugin root: "not loaded as project context. To ship context with your plugin, use a skill (`skills/<name>/SKILL.md`) instead." It is a warning; validation passes | VERIFIED (2.1.337) | `claude plugin validate .` on the P2 skeleton |
| F-71 | TypeScript 7.0.2 type-checks a hooks module against the laid types (`tsc -p .` with a `tsconfig.json` extending `.claude-plugin/types/tsconfig.json`): clean on the skeleton, and a deliberate `const x: number = "x"` in `hooks/register.tsx` failed with TS2322 | VERIFIED (2.1.337 types) | `npx tsc -p .`, 2026-12-06 |
| F-72 | Local `claude plugin validate --profile directory` raises nothing for a `package.json` or a `package-lock.json` at the plugin root. This says nothing about the portal, which applies more rules (F-41); F-28 still lists lockfile installs as held for review | VERIFIED (2.1.337) | Validated a copy of the skeleton with each file added |
| F-73 | `claude --plugin-dir <path>` needs the path: run with nothing after the flag it stops with `error: option '--plugin-dir <path>' argument missing` | VERIFIED (owner, 2.1.337) | Owner's terminal, 2026-12-06 |
| F-74 | A `<Button>`'s address (what `ui.press` names) is its `key`, else its `label`, else its children **when they are one string** (`<Button onPress={f}>Open</Button>` gets key and label `Open`). Only a Button with none of these throws `JSX element <Button> needs a key: its address, what e.element carries at ui.press (the label when absent; a Button of other children than one string has a label or a key)`, and the whole `ui.render` hook is skipped. `onPress` is required by the types | VERIFIED (2.1.337) | `claude plugin test .` with each form, 2026-12-07; the kit's `find` showed `props: { key: "no key", label: "no key" }` for the one-string case |
| F-75 | Under `claude plugin test`, when **the plugin's** `ui.render` hook throws, `$.ui.mount` fails the test with the engine's message (`in session-groups's ui.render hook`). When **the test's own** hook (standing for the engine) throws, that hook is skipped and `mount` resolves with nothing drawn there | VERIFIED (2.1.337) | P2 deliberate-break run of `tests/ui-smoke.test.tsx`, 2026-12-07 |
| F-76 | Test kit (`claude-code/testing`, 2.1.337): nothing beneath the plugins answers an event, so a test that calls `$.session.start` must answer it (`on('session.start', (_, e) => ({ cwd: e.cwd }))`), else `HooksError: no implementation for session.start`; `ui.keepsBeneath()` rejects when the test has its own `ui.render` hook at that site (use `find`); `console` is not typed (the tsconfig `lib` has no DOM) | VERIFIED (2.1.337) | Errors while writing the P2 tests, 2026-12-07 |
| F-77 | `claude plugin validate` **type-checks** the hooks module and the `*.test.ts(x)` files with its own copy of the API types (no `.claude-plugin/types/` needed), as strictly as `strict` + `noUncheckedIndexedAccess` (it reported TS7006 implicit `any`, TS2322 for `arr[0]` as `number` and for `null` as `string`). It lists them as **warnings** (`--json`: `warnings[].message` = `error TS…`, `path` = `line L, column C`), exits 0 and prints `Validation passed with warnings`. `--strict` fails on them, but on every other warning too | VERIFIED (2.1.337) | Probe module and test in a copy of the repo, 2026-12-07 |
| F-78 | Claude Code for CI: `npm install -g @anthropic-ai/claude-code@<version>` (the npm package ships the binary for linux, macOS and Windows through optional dependencies; its own `.d.ts` is `sdk-tools.d.ts`, not the hooks API). `claude plugin validate` and `claude plugin test` work **with no login**: run with an empty `HOME` and no environment, both passed. A first interactive run with no login stops at the onboarding screen (theme picker) and loads no plugin, so it lays no types (F-69) | VERIFIED (2.1.337, macOS and Linux) | `npm view`/`npm pack` of 2.1.337; `env -i HOME=<empty> claude plugin validate/test .`; a pseudo-terminal run; GitHub Actions `ubuntu-latest` run 47810331190 passed S-1, S-3, S-4, 2026-12-07 |

## 2f. Learned in P3 (domain, 2026-12-07)

| ID | Fact | Status | Evidence |
|---|---|---|---|
| F-79 | `$.store` is the plugin's own key-value store: one JSON file of the plugin's under the user's Claude Code configuration folder, **shared by all sessions**, kept across sessions and hot reloads. `get(key)` answers `Promise<unknown>` (`undefined` when unset); `set` takes `unknown` that must be JSON data (read back as `JSON.parse(JSON.stringify(value))`); also `delete`, `keys`, and versioned reads/writes (`{ isVersioned: true }`, `{ ifVersion }`) for safe concurrent updates. A write takes the store's lock and rejects with nothing written if it can't get it in time; the whole store is capped at 4 MiB of JSON. The state contract (`PluginState`) types **`$.state` only**, so the plugin must type and check its stored values itself | VERIFIED (types, 2.1.337) | `$.store` doc, `StoreGetCall`, `StoreSetCall`, `PluginState` in `.claude-plugin/types/claude-code/index.d.ts` |

## 3. Unverified: to check in P1

| ID | Question | How to check |
|---|---|---|
| U-1 | ~~Does a hook-set `sessionTitle` show in `/resume` and survive a restart?~~ **Not needed: no `/resume` labels (D-33)** | Spike sets a title; restart; open `/resume` |
| U-2 | ~~Does `/resume` search match label text (group name), and does the emoji render?~~ **Not needed: no `/resume` labels (D-33)** | Type the group name in `/resume` |
| U-3 | ~~Does a hook's `sessionTitle` replace an existing `/rename` title?~~ **Not needed: no `/resume` labels (D-33)** | `/rename foo`, then trigger the hook |
| U-4 | ~~Can a mod's `$.fs` read `~/.claude/projects/**`? Permission prompts? Speed on large files with partial reads?~~ **Answered by F-65** | Spike reads metadata from all local sessions and times it |
| U-5 | ~~`$.session.load({ id })` from a pane: same-project id resumes; other-project id rejects with what error?~~ **Answered by F-64** | Spike buttons for both cases |
| U-6 | ~~Pane in terminal: keyboard navigation, collapsible headers with `Select`/`Button`, focus behavior~~ **Answered by F-66** | Spike pane with two fake groups |
| U-7 | ~~`$.command.register` passes arguments (for subcommands)? Does `groups` clash with anything?~~ **Answered by F-67** | Spike `/groups a b` echoes args |
| U-8 | ~~How a module reads `userConfig` values~~ **Answered by F-68** | Spike option `label_titles` |
| U-9 | ~~When does the auto-generated title appear relative to the second `UserPromptSubmit`?~~ **Not needed: no `/resume` labels (D-33)** | Spike logs `session_title` and reads the `ai-title` record (metadata only) |
| U-10 | ~~Exact values `/color` accepts~~ **Answered by F-62** | Run `/color` with no args or read its help |
| U-11 | ~~Does the directory accept third-party hooks-module plugins with panes?~~ **Answered by F-25**: mods are listed. Panes specifically aren't mentioned; confirm at the P5 portal validation | Owner supplied the docs link 2026-12-03 |
