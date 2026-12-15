# Changelog

All notable changes to this project are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.1.3] - 2026-12-15

Installs from this repository, and follows what the directory's own validation asked for. `/groups` works as before.

### Added
- Install with one line, in a Claude Code session: `/plugin install session-groups --marketplace moiam/session-groups` (`.claude-plugin/marketplace.json`, D-50).
- The landing page is published at <https://moiam.github.io/session-groups/> (D-51). Repository only; the plugin is unchanged by it.

### Changed
- Only `hooks/register.tsx` touches Claude Code's engine object; the rest of the plugin gets just the calls it needs. The session reader can now only list a folder, read part of a file and read two environment variables. No change in what the plugin reads, stores or shows (D-52).
- The README says what each of the plugin's hooks does, and leads with the install line; trying it from source moved to the repository's README.
- `documentationUrl` and `privacyPolicyUrl` in `plugin.json` point at the plugin folder's page, which shows the same README.

## [0.1.2] - 2026-12-13

States the oldest Claude Code it runs on. The version submitted to the directory, in place of 0.1.1.

### Changed
- `plugin.json` declares `"engines": {"claude-code": ">=2.1.333"}`, and the README's requirements say "Claude Code 2.1.333 or later". Older versions can't load the plugin (it uses the `ui.key` event, new in 2.1.333), so they are now told so up front instead of installing a plugin that can't start (D-49).

### Added
- `CONTRIBUTING.md`: how to report bugs and security problems, the privacy rules a change must keep, setup, the checks, commits (DCO sign-off, AI-assistance trailer) and pull requests. Repository only; the plugin is unchanged.

## [0.1.1] - 2026-12-09

Fixes from the code review of 0.1.0 (S-9), each with a test that fails without it. The version submitted to the directory.

### Fixed
- A chat whose folder Claude Code didn't record (its folder only guessed from the project name, so `~/my-app` read as `~/my/app`) no longer gets a `cd` into the guess: the list and `/groups back` ask to run `claude --resume <id>` in the chat's own folder, and whether it is "in another folder" is decided by its project name.
- Enter pressed twice while the list resumes a chat or changes a group acts once: the list runs one action at a time and ignores keys meanwhile.
- With groups saved by a newer version of Session Groups, every `/groups` command and the list say so, instead of answering as if there were no groups.
- A change that would take the plugin's storage past Claude Code's 4 MiB (F-79) is refused at once with its own message, not retried and reported as "busy".
- Enter on a group header while searching does nothing (every group is shown open then); it used to change which groups were open once the search was cleared.
- While a group is named or renamed, the search field draws no caret of its own, so there is one caret, in the name.
- A band shorter than 5 rows keeps to its rows: the header and hint give way and the search is drawn on one row.
- Examples in errors quote a group name with spaces (`/groups move "Mobile app" down`); a taken name during a rename no longer says "pick it above"; the `/groups` description lists `unrule`.

### Added
- Landing page in `site/` (static HTML, outside the plugin; not published with it). It shows the plugin, its screens, install steps and privacy statement. Served locally, see `site/README.md`.

### Changed
- Release tags are signed with `git tag -s`; `claude plugin tag` alone makes them unsigned (F-120).
- Two approved list snapshots changed by the one caret ("naming a new group", "renaming a group"); the owner approved them again on 2026-12-09 (S-7).

## [0.1.0] - 2026-12-09

First release, for Anthropic's plugin directory. Claude Code in the terminal only; tested on Claude Code 2.1.339.

### Highlights
- Named, color-coded groups of chats across all projects, filled from rules (folder, branch, title) that also apply to past chats, or by hand.
- `/groups` opens a keyboard-driven list in the band above the prompt: open and close groups, search titles, groups, folders and branches, resume a chat of this project with Enter, and see the command for a chat elsewhere. `/groups back` returns to the chat left.
- From the list: mark several chats, move them into a group or out of one, make a group, and color, rename or delete groups (Space shows the actions).
- `/groups` commands to manage groups and rules; the `marker_style` option (`symbols` or `emoji`).
- Reads session metadata only, never message text; stores only groups, rules and session IDs in Claude Code's plugin storage; no network.

The sections below record how 0.1.0 was built, phase by phase.

### Added
- P0: specification, build workflow, harness, decision log, platform facts, phase briefs, audit trail, authorship statement.
- P1: platform facts F-39 to F-68 from the throwaway spike (keyboard-driven list in the band above the prompt, search in the prompt box, resume and way back, `/color` palette, session-file title records); decisions D-20 to D-33; audit entry A-002.
- P2: empty but valid plugin (`plugin.json` 0.0.1 with the `marker_style` option, a hooks module that registers nothing, empty state contract), domain folders that each state what they may import, and sensors S-1 to S-4 running before every commit (`scripts/git-hooks/pre-commit`) and in CI (`.github/workflows/sensors.yml`) through one script, `scripts/sensors.sh`. S-4 (`scripts/check-boundaries.sh`) enforces the privacy and structure rules with agent-readable messages. Platform facts F-69 to F-78; decisions D-34 to D-36. Commits are signed (Q-4).
- P3: `/groups` commands with text output (new, rule, rules, unrule, add, unassign, color, rename, move, delete; `back` answers but does not work until P4). A session reader that takes only metadata from Claude Code's session files and never parses message content; pure rule matching (folder, branch, name); groups, rules and hand assignments kept in `$.store`, safe across sessions. Sensors S-5 (nothing from a session's content reaches output, storage or a log) and S-6 (the reader survives format changes). New groups get a soft `default` color (D-38). Platform facts F-79 to F-91; decisions D-37, D-38. A rule a group already has is refused (D-39).
- P4: `/groups` alone opens the list in the band above the prompt, driven from the keyboard at once: groups with their colors, the current chat's group open, ↑↓ / ←→ / Tab / digits, search as you type in the prompt box (titles, groups, folders, branches), Enter resumes a chat of this project in place, a chat of another project shows the command that resumes it, and a busy Claude gets a warning instead. `/groups back` returns to the chat left, and the list offers a back row. `Ctrl+X X` puts the chat under the cursor in a group by hand (D-41). Mark several chats with `Ctrl+X M` or `Shift+↑↓` and move them together, take them out of their groups, or make a new group for them from the picker (D-42). With the search empty, Space shows an actions bar at the foot of the band that stays until hidden: On a chat it offers M mark, X group, N new group; on a group's header C color, R rename, D delete (after asking: D again) (D-43 to D-45). Chats without a title read "Untitled", and chats started outside a git repository show no branch instead of `HEAD` (F-96). The `marker_style` setting draws emoji markers. Sensors S-7 (20 approved snapshots of the list) and S-8 (performance over 1,000 sessions). Audit entry A-005. Platform facts F-92 to F-97.

### Changed
- P5: the plugin now lives in `plugin/`, so only what ships is published; docs, scripts and development files stay at the repo root (D-46). S-4 gained two rules: no development or system files in `plugin/` (S4-7), and `plugin/LICENSE` equal to `LICENSE` (S4-8). Slug `session-groups` confirmed (D-10). Directory icon (D-47). README screenshots taken in a sandbox with synthetic data only. The plugin's README (`plugin/README.md`) written for users: install, quick start, keys, commands, privacy, limits, troubleshooting, uninstall and data removal, support; `plugin.json` links documentation, support and privacy. The directory's current guidance recorded as platform facts F-98 to F-111.
- The project describes itself without comparisons to other products; history rewritten and repository recreated to match (D-40).
- Checks pinned to Claude Code 2.1.339 (was 2.1.337).
- SPEC v0.3.10: the bar's chat and group levels; color and rename from the list (R-PNL-15, D-45). v0.3.9: delete from the list (R-PNL-14, D-44). v0.3.8: Space actions menu (R-PNL-13, D-43). v0.3.7: several chats at once, new group from the list (R-PNL-12, D-42). v0.3.6: `HEAD` is no branch; untitled chats read "Untitled". v0.3.5: `/groups` alone opens the list (no text overview). v0.3.4 (duplicate rules refused, R-RULE-9); v0.3.3: no stored collapse state (D-37), `~` expands only in folder patterns, `default` color first, `/groups` details (quotes, delete dialog, text overview until P4). D-03 superseded by D-32.
- SPEC v0.3: the `/groups` list lives in the band above the prompt and works from the keyboard at once; the search is the prompt box's draft; chats can be assigned to a group by hand (`/groups add`); `/groups back` returns to the previous chat; colors are `/color`'s eight, ordered for contrast.

### Fixed
- P4 review (S-9): a refused new-group name or rename no longer leaves the name in the search; a digit with nothing to pick starts a search; `/groups back` without the chat's project compares folders; the resume toast says when the way back wasn't saved; a short band keeps its height; `HOME=/` no longer shows folders as `~`.

### Removed
- Group labels in session titles (`/resume`) and the `label_titles` setting: the plugin never changes session titles (D-33).
