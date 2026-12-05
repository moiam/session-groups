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
| D-03 | 2026-12-03 | Sessions join groups automatically, by rules only | Owner | Accepted |
| D-04 | 2026-12-03 | Groups span all projects | Owner | Accepted |
| D-05 | 2026-12-03 | Color = emoji dots + `/color` hint; status line in v2 | Owner | Partly superseded by D-15 |
| D-06 | 2026-12-03 | Read metadata from Claude Code's session files | Owner | Accepted |
| D-07 | 2026-12-03 | POSIX `sh` scripts, no extra installs | Delegated | Superseded by D-14 |
| D-08 | 2026-12-03 | Settings in a text file in `CLAUDE_PLUGIN_DATA` | Delegated | Superseded by D-14 |
| D-09 | 2026-12-03 | One `/groups` command with subcommands | Delegated | Accepted (now registered by the module) |
| D-10 | 2026-12-03 | Slug `session-groups`, display name "Session Groups" | Proposed | Confirm before P5 |
| D-11 | 2026-12-03 | Local git repo `~/Documents/session-groups`; public GitHub repo `moiam/session-groups` | Owner | Accepted |
| D-12 | 2026-12-03 | MIT license | Delegated | Accepted |
| D-13 | 2026-12-03 | Build in phases, each closed by an owner-signed audit entry | Owner | Accepted |
| D-14 | 2026-12-03 | Built as a TypeScript hooks module with a panel; settings in `$.store` | Owner | Accepted |
| D-15 | 2026-12-03 | Show groups in `/resume` via title labels; grouped panel with headers, collapse and Enter-to-resume via `/groups` | Owner | Accepted |
| D-16 | 2026-12-03 | Other projects' sessions shown in the panel, marked ↗, Enter shows the resume command | Owner | Accepted |
| D-17 | 2026-12-03 | Apply harness engineering (Böckeler/Fowler): guides, sensors, steering loop | Owner | Accepted |
| D-18 | 2026-12-03 | The repo's documents are the context for every future chat | Owner | Accepted |
| D-19 | 2026-12-03 | Authorship practices in AUTHORS.md (human author, AI-assistance trailers and disclosure, owner sign-off) | Owner asked; practices Delegated | Accepted, signing setup pending (Q-4) |
| D-20 | 2026-12-03 | Markers use Claude Code's symbol style by default (a `●` in the group's color, `▾`/`▸`, `↗`, `◆` current session); emoji is a setting (`marker_style`) | Owner | Accepted |
| D-21 | 2026-12-03 | The grouped list shows **every session `/resume` can list** (all folders, as with Ctrl+A), searchable, and says which folder and session you are in | Owner | Accepted |
| D-22 | 2026-12-03 | After resuming from the list, offer a way back to the previous session (`back` command + "↩ Volver" row + notice) | Owner raised the problem; solution Proposed by Claude | Proposed, testing in P1 |
| D-23 | 2026-12-03 | The list must feel integrated in Claude Code's main screen, not a side panel; which surface (in the conversation, the band above the prompt, or the pane) is chosen after the owner compares them in the spike | Owner | Open (Q-6) |
| D-24 | 2026-12-03 | In `/resume` titles (plain text, no color possible), the label is `Backend · title` with symbols style and `🔵 Backend · title` with emoji style | Proposed | Confirm with owner |
| D-25 | 2026-12-05 | The list is fully usable from the keyboard the moment it opens, with no click or focus chord. Owner found the pane needed a click and `here`/band kept keys in the prompt. Approach under test: list in the band above the prompt, driven by the prompt's own keys (`ui.key` on `Prompt`, F-51), like `/resume` | Owner (requirement); approach Proposed by Claude | Testing in P1 |
| D-26 | 2026-12-05 | Number keys pick chats **within the folder/group the cursor is in** (1–9, 0 = 10th), so the numbering follows you instead of covering only the first rows of the list | Owner | Accepted |
| D-27 | 2026-12-05 | On open, only the group holding the current chat is expanded; the rest start collapsed | Owner | Accepted (replaces R-PNL-5's "remember collapse state" for the initial view) |

---

### D-03: rules only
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
| Q-4 | Set up commit signing (SSH key via GitHub) | Owner | P2 start |
| Q-5 | Final slug (D-10) | Owner | Before P5 |
| Q-6 | Which surface for the grouped list: in the conversation (`$.ui.place`), band above the prompt (`AbovePrompt`), or pane (D-23) | Owner | P1 gate |
