# Decision Log

Every design decision, who made it, and why. History is never edited: a changed decision gets a new entry, and the old one is marked *Superseded by D-xx*.

**Owner values**
- **Owner**: decided by the repo owner.
- **Delegated**: decided by Claude because the owner asked it to decide "as a senior developer of Claude, in the style Claude Code is built". The owner can overturn it at any time.
- **Proposed**: suggested, not yet confirmed.

| ID | Date | Decision | Owner | Status |
|---|---|---|---|---|
| D-01 | 2026-12-03 | Open source, published via Anthropic's plugin directory | Owner | Accepted |
| D-02 | 2026-12-03 | Terminal Claude Code only, stated in the README | Owner | Accepted |
| D-03 | 2026-12-03 | Sessions join groups automatically, by rules only | Owner | *Superseded by D-32* |
| D-04 | 2026-12-03 | Groups span all projects | Owner | Accepted |
| D-05 | 2026-12-03 | Color = emoji dots + `/color` hint; status line in v2 | Owner | Partly superseded by D-15 |
| D-06 | 2026-12-03 | Read metadata from Claude Code's session files | Owner | Accepted |
| D-07 | 2026-12-03 | POSIX `sh` scripts, no extra installs | Delegated | Superseded by D-14 |
| D-08 | 2026-12-03 | Settings in a text file in `CLAUDE_PLUGIN_DATA` | Delegated | Superseded by D-14 |
| D-09 | 2026-12-03 | One `/groups` command with subcommands | Delegated | Accepted (now registered by the module) |
| D-10 | 2026-12-03 | Slug `session-groups`, display name "Session Groups" | Owner | Accepted 2026-12-08 (Q-5) |
| D-11 | 2026-12-03 | Local git repo `~/Documents/session-groups`; public GitHub repo `moiam/session-groups` | Owner | Accepted |
| D-12 | 2026-12-03 | MIT license | Delegated | Accepted |
| D-13 | 2026-12-03 | Build in phases, each closed by an owner-signed audit entry | Owner | Accepted |
| D-14 | 2026-12-03 | Built as a TypeScript hooks module with a panel; settings in `$.store` | Owner | Accepted |
| D-15 | 2026-12-03 | Show groups in `/resume` via title labels; grouped panel with headers, collapse and Enter-to-resume via `/groups` | Owner | Accepted; the `/resume` labels part *Superseded by D-33* |
| D-16 | 2026-12-03 | Other projects' sessions shown in the panel, marked ↗, Enter shows the resume command | Owner | Accepted |
| D-17 | 2026-12-03 | Apply harness engineering (Böckeler/Fowler): guides, sensors, steering loop | Owner | Accepted |
| D-18 | 2026-12-03 | The repo's documents are the context for every future chat | Owner | Accepted |
| D-19 | 2026-12-03 | Authorship practices in AUTHORS.md (human author, AI-assistance trailers and disclosure, owner sign-off) | Owner asked; practices Delegated | Accepted; signing set up 2026-12-06 (D-34) |
| D-20 | 2026-12-03 | Markers use Claude Code's symbol style by default (a `●` in the group's color, `▾`/`▸`, `↗`, `◆` current session); emoji is a setting (`marker_style`) | Owner | Accepted |
| D-21 | 2026-12-03 | The grouped list shows **every session `/resume` can list** (all folders, as with Ctrl+A), searchable, and says which folder and session you are in | Owner | Accepted |
| D-22 | 2026-12-03 | After resuming from the list, offer a way back to the previous session (`back` command + "↩ Volver" row + notice) | Owner raised the problem; solution Proposed by Claude | Accepted 2026-12-06 by the owner after the spike: the row (Enter) and the command both return; the command loads after its hook returns (F-57) |
| D-23 | 2026-12-03 | The list must feel integrated in Claude Code's main screen, not a side panel; which surface (in the conversation, the band above the prompt, or the pane) is chosen after the owner compares them in the spike | Owner | Accepted 2026-12-06: **the band above the prompt, driven from the keyboard** (Q-6) |
| D-24 | 2026-12-03 | In `/resume` titles (plain text, no color possible), the label is `Backend · title` with symbols style and `🔵 Backend · title` with emoji style | Proposed | *Superseded by D-33* |
| D-25 | 2026-12-05 | The list is fully usable from the keyboard the moment it opens, with no click or focus chord. Owner found the pane needed a click and `here`/band kept keys in the prompt. Approach under test: list in the band above the prompt, driven by the prompt's own keys (`ui.key` on `Prompt`, F-51), like `/resume` | Owner (requirement); approach Proposed by Claude | Accepted 2026-12-06 by the owner after testing spike v3 (F-55) |
| D-26 | 2026-12-05 | Number keys pick chats **within the folder/group the cursor is in** (1–9, 0 = 10th), so the numbering follows you instead of covering only the first rows of the list | Owner | Accepted |
| D-27 | 2026-12-05 | On open, only the group holding the current chat is expanded; the rest start collapsed | Owner | Accepted (replaces R-PNL-5's "remember collapse state" for the initial view) |
| D-28 | 2026-12-06 | The list's search field is clearly visible as a search box (a frame like a search input), and Space types into it like any other character | Owner | Accepted |
| D-29 | 2026-12-06 | Editing the search text gives the same capabilities as Claude Code's prompt box (move the caret, word jumps and other shortcuts, delete, undo, paste). Approach under test: the search text **is** the prompt box's draft, mirrored into the list with `prompt.edit`/`prompt.change` and painted while the list is open; ←→ collapse/expand only while the search is empty | Owner (requirement); approach Proposed by Claude | Accepted 2026-12-06 by the owner after testing spike v3.2 (F-58) |
| D-30 | 2026-12-06 | Prefer Claude Code's symbols and colors from Claude Code's palette over emoji everywhere. Group colors are Claude Code theme keys (F-61), so they follow the person's theme; in `/resume`, where no color is possible (F-60), the label is plain text in symbol style. Emoji stays only as the `marker_style` setting (D-20) | Owner | Accepted |
| D-31 | 2026-12-06 | Groups must stand apart at a glance. Group colors are `/color`'s eight colors (F-62), ordered so neighbouring groups differ most in hue; each group has a blank line before it, its name bold in its color, and a bar in its color on each chat row. Refines D-30's color source (theme keys alone were too alike) | Owner (requirement); approach Proposed by Claude | Accepted 2026-12-06 by the owner after testing spike v3.5 |
| D-32 | 2026-12-06 | A chat can be **assigned to a group by hand**; a manual assignment wins over rules. Chats not assigned by hand keep the rule behavior (folder, branch, name; first match wins, else Ungrouped). Reason: the owner works from one folder, so folder rules put every chat in one group. Supersedes the non-goal "Adding a session to a group outside rules" and narrows R-RULE-5 (manual assignments are stored per session id; rule membership is still computed) | Owner | Accepted (in SPEC v0.3 §2, §4.2) |
| D-33 | 2026-12-06 | **No labels in `/resume`.** The plugin never changes session titles; groups are shown only in its own list. Reason: after seeing a label in `/resume`, the owner judged it of no use there (plain text, no color, F-60). Drops SPEC §4.7, the `label_titles` option and U-1–U-3, U-9 | Owner | Accepted |
| D-34 | 2026-12-06 | Commits and tags are signed with an SSH key the owner registered on GitHub as a signing key; signing is switched on for this repo (`commit.gpgsign`, `tag.gpgsign`). Answers Q-4 | Owner | Accepted |
| D-35 | 2026-12-06 | TypeScript for sensor S-2 comes from a private `package.json` that lists only `typescript`, pinned exactly (`7.0.2`), with **no lockfile** (`.npmrc`: `package-lock=false`). Reason: `npx tsc -p .` then works the same locally and in CI; TypeScript 7 depends only on its own per-platform binaries, all pinned to the same version, so it stays reproducible without a lockfile; and the directory holds "lockfile installs" for manual review (F-28). Alternative rejected: no `package.json`, sensor `npx -p typescript@7.0.2 tsc -p .` | Owner (chose Claude's proposal) | Accepted |
| D-36 | 2026-12-07 | **Type checking in CI.** S-1 also fails when `claude plugin validate` reports a type error (it lists them as warnings and still passes, F-77). In CI, where Claude Code's API types can't be laid (F-69, F-78), S-2 (`tsc`) is skipped with a visible notice and S-1's type check stands in for it; locally and in the pre-commit hook S-2 runs as before. Alternatives rejected: no type check in CI; committing the API types (Anthropic's file, over 256 KiB, it would ship inside the plugin, F-28); `validate --strict` (also fails on warnings we can't remove, such as F-70) | Owner (chose Claude's proposal) | Accepted 2026-12-07 |
| D-37 | 2026-12-07 | **What the store keeps.** `$.store` holds the groups (name, color, position), their rules, the manual assignments (by session ID) and the way-back pointer, as SPEC §5 says. **Collapse state is never stored**: it lasts only while the list is open (R-PNL-5, D-27). Fixes the P3 brief (task 6 listed collapse state and left out assignments and the pointer) and SPEC R-GRP-1/R-GRP-4, which still gave each group a stored collapsed/expanded state from before D-27 (SPEC v0.3.1) | Owner (chose Claude's proposal) | Accepted 2026-12-07 |
| D-38 | 2026-12-08 | **A new group's color.** `/groups new <name>` with no color gives the group `default`, a soft color that doesn't stand out, listed first among the colors; any of `/color`'s eight can be given instead. Replaces R-CLR-1's "a new group takes the next one" (rotation through the palette). Named `default` after `/color`'s own neutral value (F-62). How it's drawn is P4; Claude's proposal: the theme key `subtle` (F-61) for its marker and bar, with the name in the normal text color, so it stays apart from Ungrouped (dim, no marker) | Owner (asked for a soft default color, first in the list); name and drawing Proposed by Claude | Accepted 2026-12-08; drawing to confirm in P4 |
| D-39 | 2026-12-08 | **Duplicate rules are refused.** `/groups rule` with a rule the group already has (same kind and pattern; names ignoring case, a folder's trailing `/` ignored) answers a one-line error naming the existing rule, and nothing is stored (R-RULE-9). Seen in the P3 walkthrough: a duplicate matched nothing new and only cluttered `/groups rules`. Duplicates already stored are kept, not silently dropped, so rule numbers don't shift under the person | Owner | Accepted 2026-12-08 |
| D-40 | 2026-12-08 | **The project describes itself on its own terms, history included.** Comparisons with other products were dropped from the description everywhere (README, CLAUDE.md, SPEC, `plugin.json`, the audit log's A-001 summary, the GitHub description), because the concept goes beyond them. To leave no trace in any commit, the history was rewritten and the GitHub repository deleted and created again. Authors, dates and messages are unchanged; commits signed before are signed again with the owner's key, unsigned ones stay unsigned; commit hashes changed, and the hashes the docs cite were remapped to the new ones. This is the one owner-approved exception to "the audit log is never rewritten". CI run links and hashes from before 2026-12-08 refer to the old repository. A local mirror of the old history is kept outside the repository | Owner (chose to rewrite the history and recreate the repository, and gave Claude explicit permission to delete it) | Accepted 2026-12-08 |
| D-41 | 2026-12-08 | **Assigning a chat from inside the list.** `Ctrl+X X` on a chat opens (owner's choice; Claude proposed `Ctrl+X G`, "group") a picker in place of the list: each group with its number and marker, plus "↩ Back to its rules" when the chat is assigned by hand; `↑↓` and `Enter`, or the group's digit, put the chat there (the same store change as `/groups add`/`/groups unassign`); `Esc` cancels. Why that key: every typed character goes to the search (R-PNL-9) and Ctrl/Meta shortcuts edit it, but an unbound `Ctrl+X` chord ending in a letter reaches the plugin's `ui.key` hook as one key, spelled whole (`ctrl+x g`, `UiKeyInput` doc), and `Ctrl+X` is the prefix of Claude Code's own chords (`ctrl+x tab`, `ctrl+x ctrl+a`). Alternatives: a plain letter (would type into the search); `Shift+Enter` (Claude Code's newline, may differ by terminal); a header-only action (no chat chosen). The owner tried `Ctrl+X G` in a real session and it worked; they chose `Ctrl+X X`. Claude Code also binds `Ctrl+X X` to close a pane (F-95), so it may not arrive, or may close an open pane: **if it clashes, the key goes back to `Ctrl+X G`** (owner) | Owner (Claude proposed) | Accepted 2026-12-08 with `Ctrl+X X`; fallback `Ctrl+X G`. Confirmed in the owner's walkthrough 2026-12-08 |
| D-42 | 2026-12-08 | **Several chats at once, and new groups, from inside the list.** `Ctrl+X M` marks or unmarks the chat under the cursor; `Shift+↑↓` marks the chats it moves over; marks stay while the search changes, and `Esc` clears them before it closes the list. With chats marked, `Ctrl+X X` opens the picker for all of them: a group moves them all there by hand, in one store change (all or none); "↩ Out of their groups, back to their rules" (shown when one is assigned by hand) removes their hand assignments, so a chat a rule matches stays in that rule's group; "+ New group…" takes a name in the prompt box (Enter makes the group, `default` color, and puts the chats in it; `Esc` goes back and the box gets the search back). Chats are never deleted: Claude Code offers no way to, and rule 5 forbids writing its files. "Copy" is a move: a chat is in one group (R-RULE-3) | Owner (from Claude's options) | Accepted 2026-12-08 in the session chat: "remove" means out of the group, back to the rules; "create" means a new group from the picker; both marking keys. Confirmed in the owner's walkthrough 2026-12-08 |
| D-43 | 2026-12-08 | **Space opens an actions menu in the list.** With the search empty, Space shows one line at the foot of the band, like Claude Code's "press again" notices: `┄ Space · M mark  X group  N new group  Esc cancel`; its keys act (M marks or unmarks the chat under the cursor, X opens the picker for the marked chats or that one, N goes straight to a new group's name, for them or with no chats). **The bar stays** (owner, 2026-12-08: so the person needn't press Space before each action): moving, folding, Enter and the picker keep it; Esc or Space hide it; a typed character starts a search, which hides it. Why: the owner found the `Ctrl+X` chords hard to use and asked for a notice after `Ctrl+X`; the plugin can't see a lone `Ctrl+X` (F-97), so the menu hangs off a key it does see. A leading space searches nothing (the search is trimmed), so Space is free while the search is empty; while searching it types, and the chords (D-41, D-42) still work | Owner (chose Claude's recommendation, then made the bar stay) | Accepted 2026-12-08 in the session chat |
| D-44 | 2026-12-08 | **Deleting from the list.** D in the actions bar (or `Ctrl+X D`, while searching) acts on what the cursor is on. On a group's header it asks at the foot of the band, like Claude Code's "press again" notices (`Delete group «X»? … D again or Enter delete · Esc keep`); confirmed, the group goes with its rules and hand assignments, as `/groups delete` (R-GRP-3), deleted by ID. On chats (the marked ones, or the one under the cursor) those put in a group by hand leave it at once, back to their rules; a chat a rule holds stays, and a notice says which rule to change. Ungrouped can't be deleted. Chats are never deleted (rule 5, no API). The bar's label follows the cursor: "delete group" or "out of group" | Owner (asked for delete in the list; Claude proposed the per-target meaning) | Accepted 2026-12-08; confirmed in the owner's walkthrough. **Its chats part is superseded by D-45**: D is a group's action only |
| D-45 | 2026-12-08 | **The actions bar has two levels: chats and groups.** It shows what applies where the cursor is, so chat work and group work don't mix. On a chat (or the back row): M mark, X group (move into a group, or out of it from the picker), N new group, all actions on chats that involve groups. On a group's header: C color (a picker of `/color`'s palette, each in its color, the current one marked, `↑↓`/Enter or its digit, Esc cancels), R rename (the new name typed in the prompt box, filled with the old one; Enter renames, Esc gives the search back), D delete group (D-44's question). On Ungrouped's header: nothing (`Space or Esc hide`). A letter of the other level changes nothing and says where it works. Taking chats out of groups is only in X's picker. Renames and recolors act by ID | Owner (proposed by the owner; Claude drew it up, the owner confirmed it and added R) | Accepted 2026-12-08 in the session chat |

---

### D-03: rules only
*Superseded by D-32 (2026-12-06): a chat can also be assigned to a group by hand.*

Alternatives: (a) manual only, (c) manual plus rules. Claude recommended (c); **the owner chose rules only.** Consequence: no "add this session" command. Group one session by renaming it and adding a `name` rule (R-RULE-7).

### D-06: read session files
Alternative (a): the plugin stores its own names. **Claude recommended (a)** because the format is undocumented and draws privacy scrutiny. **The owner chose to read session files.** Safeguards, as agreed in the design session:
- Read-only, and metadata only. It reads the session ID, folder, branch, title or `/rename` name, color, and last-modified time. It never reads what you or Claude wrote.
- All format knowledge lives in one small script. If a field is missing, the listing falls back to the session ID and date instead of breaking. Test files with sample data catch format changes when Claude Code updates.
- It honors `CLAUDE_CONFIG_DIR` (a custom Claude Code config folder) and skips background agent sessions.

*Note (D-14):* "one small script" is now one module folder, `hooks/sessions/`. Session color is no longer read (not needed after D-15).

### D-07 / D-08 → superseded by D-14
Originally chosen because every official classic hook runs through `sh` and the plain plugin data folder needs no API. Both were superseded when the owner required real group headers and collapsing, which need a panel, and panels exist only for hooks modules (F-11).

### D-14: TypeScript hooks module
**Why:** The owner required headers, collapsing and resuming inside Claude Code (D-15). Only hooks modules can draw a panel and resume a session (F-11, F-12). Anthropic's own `code-modernization` plugin uses the same approach (F-17). Hooks modules also receive classic events, so title labels need no separate shell script (F-23).
**Trade-off:** directory acceptance for third-party module plugins is unconfirmed (U-11, risk R-3).

### D-15: groups in `/resume` and the grouped panel
**Owner's requirement:** groups must appear when listing sessions, as real groups with headers and collapsing.
**What's possible:** the built-in `/resume` picker can't be changed (F-11). So: (1) title labels make groups visible and searchable in `/resume` (F-6, F-10); (2) `/groups` opens our own panel with headers, collapse and Enter-to-resume (F-12, F-13).
**Rejected:** overriding `/resume` itself (unclear if allowed; surprising to users; review risk).

### D-16: other projects in the panel
Owner approved Claude's recommendation. `$.session.load` resumes only the current project's sessions (F-12), so others show their `cd … && claude --resume` command.

### D-17: harness engineering
Owner asked to apply "Harness Engineering in the Fowler style". Implemented in [HARNESS.md](HARNESS.md).

### D-18: documents as the shared context
Owner: the documents will be used by other chats during the build, so precision must not depend on any chat's memory. Implemented by CLAUDE.md (entry point and rules), phase briefs (self-contained work orders), PLATFORM-FACTS.md (evidence-based facts), and the end-of-session protocol.

### D-19: authorship
Owner asked how to make authorship clear. Practices in [AUTHORS.md](../AUTHORS.md). The owner chose the GitHub name **moiam** for the copyright line, AUTHORS and `plugin.json` (Q-3). Commits use the owner's GitHub private address so they link to the account without exposing a personal email. Open: commit signing setup (Q-4).

## Open questions

| ID | Question | Owner | Due |
|---|---|---|---|
| Q-1 | ~~GitHub remote~~ Answered 2026-12-03: public `moiam/session-groups` (D-11) | Owner | Closed |
| Q-2 | ~~Directory acceptance of hooks-module plugins~~ Answered 2026-12-03 from the docs link the owner supplied: the directory lists mods (F-25) | Owner | Closed |
| Q-3 | ~~Name for LICENSE, AUTHORS, `plugin.json`~~ Answered 2026-12-03: the GitHub name **moiam** | Owner | Closed |
| Q-4 | ~~Set up commit signing (SSH key via GitHub)~~ Answered 2026-12-06: SSH signing key on GitHub, signing on for this repo (D-34) | Owner | Closed |
| Q-5 | ~~Final slug (D-10)~~ Answered 2026-12-08: `session-groups`, confirmed by the owner in the P5 chat; no reserved word or prefix (F-101) | Owner | Closed |
| Q-6 | ~~Which surface for the grouped list~~ Answered 2026-12-06: the band above the prompt (`AbovePrompt`), keyboard-driven (D-23) | Owner | Closed |
