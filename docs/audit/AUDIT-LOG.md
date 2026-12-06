# Audit Log

Oldest first. Never rewritten. Rules: [README](README.md).

---

## A-001 · 2026-12-03 · Discovery, design and foundations

|                  |                                                                 |
| ---------------- | --------------------------------------------------------------- |
| **Phase**        | P0                                                              |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.335)                   |
| **Source**       | The design conversation, written up from its record and summary |
| **Sign-off**     | **Approved by owner 2026-12-03**, owner                         |

### Scope

The owner asked for an open-source Claude Code plugin that organizes terminal sessions into color-coded groups, for Anthropic's plugin directory. The owner said **not to write code or fix technical decisions** until the design was agreed. All checks of the machine were read-only; no Claude Code files were changed.

### How the design evolved

1. **Discovery.** Claude inspected how Claude Code stores sessions and plugins (F-1 to F-5, F-17 to F-21) and listed what a plugin can and can't do.
2. **First questions.** Five questions; answers became D-02 to D-06. The owner overrode Claude's recommendation twice: rules-only grouping (D-03) and reading session files (D-06).
3. **Delegation.** The owner asked Claude to make the remaining technical choices "as a senior developer of Claude, in the style Claude Code is built" → D-07 to D-12 (Delegated).
4. **First document draft declined.** The owner declined the first set of file writes, then added a requirement: groups must appear in the `/resume` list.
5. **`/resume` research.** Official docs confirmed `sessionTitle` hook output (F-6 to F-10). Claude reported that `/resume` would show labels but no headers or collapsing.
6. **Owner's requirement: real headers and collapsing.** Claude researched Claude Code's hooks-module API: the `/resume` picker can't be changed (F-11), but a plugin can open its own panel (F-13) and resume sessions (F-12). Anthropic's own plugins use this (F-17). The owner approved → D-14, D-15, D-16; D-07 and D-08 superseded.
7. **Process requirements.** The owner asked for a phased workflow, harness engineering in Fowler's style, clear authorship, and documents that future chats rely on → D-13, D-17, D-18, D-19.

### Findings and evidence

See [PLATFORM-FACTS.md](../PLATFORM-FACTS.md): F-1 to F-24 with their evidence. Sources used:

- Local, read-only: `~/.claude/projects/`, `~/.claude/sessions/`, `~/.claude/history.jsonl`, `~/.claude/plugins/` (official marketplace), `claude --help`, `claude plugin --help`, strings in the Claude Code binary, the mod API type definitions.
- Official docs: code.claude.com/docs/en/hooks, /sessions, /interactive-mode.
- Method reference: B. Böckeler, _Harness engineering for coding agent users_, martinfowler.com, 2 April 2026.

### Questions and answers

| #   | Question                                    | Claude recommended                                        | Owner answered                         |
| --- | ------------------------------------------- | --------------------------------------------------------- | -------------------------------------- |
| 1   | How do sessions join groups?                | Manual + optional folder rule                             | **Rules only** → D-03                  |
| 2   | Groups per project or global?               | Global                                                    | **Global** → D-04                      |
| 3   | What does color mean in v1?                 | Emoji + `/color` hint; status line v2                     | **Same** → D-05                        |
| 4   | Where do titles come from?                  | Plugin's own names                                        | **Claude Code's session files** → D-06 |
| 5   | Terminal only?                              | Yes                                                       | **Yes** → D-02                         |
| 6   | Switch to a TypeScript module with a panel? | (Presented as the only way to get headers and collapsing) | **Yes** → D-14, D-15                   |
| 7   | Other projects' sessions in the panel?      | Yes, marked ↗                                             | **Yes** → D-16                         |

### Accepted risk: reading session files (D-06)

Safeguards as agreed in the session:

> - Read-only, and metadata only. It reads the session ID, folder, branch, title or `/rename` name, color, and last-modified time. It never reads what you or Claude wrote.
> - All format knowledge lives in one small script. If a field is missing, the listing falls back to the session ID and date instead of breaking. Test files with sample data catch format changes when Claude Code updates.
> - It honors `CLAUDE_CONFIG_DIR` (a custom Claude Code config folder) and skips background agent sessions.

Now enforced by CLAUDE.md rule 4, SPEC R-SES-1 to R-SES-5, and sensors S-4, S-5, S-6.

### Changes made

- Local repository `~/Documents/session-groups`, branch `main`.
- Files: `CLAUDE.md`, `AGENTS.md`, `README.md`, `AUTHORS.md`, `LICENSE`, `CHANGELOG.md`, `.gitignore`, `.gitmessage`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/{SPEC,WORKFLOW,HARNESS,PLATFORM-FACTS,DECISIONS}.md`, `docs/phases/P0–P5`, `docs/audit/*`.
- No plugin code.

### Risks and open questions

- Risks R-1 to R-7 (SPEC §8). R-3 (directory acceptance of module plugins) is the largest new one.
- Unverified U-1 to U-11 → P1.
- Q-1 answered by the owner: public repo `moiam/session-groups` (D-11). The owner asked Claude to create it and make the initial commit.
- Q-3 answered by the owner: the GitHub name `moiam` for LICENSE, AUTHORS and `plugin.json`.
- Commits use the owner's GitHub private address (`…@users.noreply.github.com`, repo-local setting), chosen so commits link to the GitHub account without publishing a personal email.
- Open: Q-2 (P1), Q-4 (before P2), Q-5 (before P5).

### Exit criteria (P0)

- [x] Repository and documents created
- [x] Q-1 answered; initial commit `80af76a` pushed to `moiam/session-groups`
- [x] Owner approves the documents (this entry → `Approved`)
- [x] Q-3 answered

**P0 closed.**

---

## A-002 · 2026-12-06 · P1 spike: platform verified, list design settled

|                  |                                                                 |
| ---------------- | --------------------------------------------------------------- |
| **Phase**        | P1                                                              |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.335 to 2.1.337)        |
| **Source**       | Spike sessions 2026-12-03, 2026-12-05 and 2026-12-06; findings file (counts and yes/no only) |
| **Sign-off**     | **Approved by owner 2026-12-06** (in the session chat), owner   |

### Scope
Answer every `U-*` question with a throwaway mod (`session-groups-spike`, kept outside the repo), let the owner try each variant in a separate terminal, and turn what was learned into facts, decisions and SPEC v0.3.

### Findings and evidence
| # | Finding | Evidence (how to repeat) |
|---|---|---|
| 1 | A pane takes keys only after a click and docks beside the transcript in fullscreen; a placed row has no keyboard focus | F-45, F-52 to F-54, F-66; owner walkthrough 2026-12-05 |
| 2 | A list in the band above the prompt, driven by `ui.key` on `Prompt`, works from the keyboard at once, scrolls with the cursor and hands keys back on Esc | F-51, F-55; spike v3, owner test 2026-12-06 |
| 3 | Space arrives as the named key `space` | F-56; owner saw spaces go to the chat in v3 |
| 4 | The prompt box can serve as the search field with all of Claude Code's editing; the terminal box has no selection | F-58; spike v3.2, U-17 caret synced after 20 keys |
| 5 | `$.session.load` resumes same-project chats from a key hook; refuses other projects' chats; refuses inside `command.run` but works once that hook has returned | F-57, F-64; U-5 and U-12 findings |
| 6 | Session metadata for 36 sessions in 4 folders reads in 51–65 ms with partial reads and no permission prompt; the title is in the tail for 18 of 36 | F-65; U-4 findings |
| 7 | `/resume` rows can't be drawn by a plugin and titles are plain text; the AI title arrives after the second prompt | F-59, F-60; U-9 findings; owner saw a `Documents · …` label |
| 8 | `/color` accepts eight colors plus `default`; theme keys follow the person's theme | F-61, F-62 |
| 9 | A `Button` without `key` skips the whole render, unseen by validate and `tsc` | F-63; spike v3.4 bug the owner reported |
| 10 | Commands get their arguments as one string; modules get `userConfig` as `options` | F-67, F-68 |

### Decisions
| ID | Decision | Owner | Notes |
|---|---|---|---|
| D-20 | Claude Code symbols by default, emoji as a setting | Owner | |
| D-21 | List shows every session, all folders, "you are here" | Owner | |
| D-22 | Way back after a resume: row, notice, `/groups back` | Owner (problem), Claude (solution) | Accepted after the spike |
| D-23 / Q-6 | The list lives in the band above the prompt | Owner | |
| D-24 | Label format in `/resume` | Proposed | Superseded by D-33 |
| D-25 | Keyboard works the moment the list opens | Owner (requirement), Claude (approach) | Accepted after v3 |
| D-26 | Number keys pick within the cursor's group | Owner | |
| D-27 | Only the current chat's group starts expanded | Owner | |
| D-28 | Search field framed like a search box; Space types | Owner | |
| D-29 | Search editing equals the prompt box's | Owner (requirement), Claude (approach) | Accepted after v3.2 |
| D-30 | Claude Code's symbols and palette over emoji | Owner | |
| D-31 | Contrast between groups | Owner (requirement), Claude (approach) | Accepted after v3.5 |
| D-32 | Chats can be assigned to a group by hand; rules otherwise | Owner | Supersedes a SPEC non-goal |
| D-33 | No labels in `/resume`; titles never changed | Owner | Drops SPEC §4.7, `label_titles`, U-1–U-3, U-9 |

### Changes made
- Branch `phase/P1-spike`: `docs/SPEC.md` (v0.3), `docs/DECISIONS.md`, `docs/PLATFORM-FACTS.md`, `docs/HARNESS.md` (S-7, S-8 wording), `docs/WORKFLOW.md`, phase briefs P1 to P4, `CHANGELOG.md`, this entry.
- Spike code stayed outside the repo (`~/.claude/dev-mods/<session>/session-groups-spike/`), versions v1 to v3.5. Findings file holds counts and yes/no only; no titles or IDs entered the repo.
- A spike label left on 2 local session titles; the spike removes it on their next resume or prompt with labels off, or the owner can `/rename` them.

### Sensors run
| Sensor | Result |
|---|---|
| `claude plugin validate <spike>` | Passed (directory warnings only: README, LICENSE, icon; not applicable to a spike) after every version |
| `tsc -p <spike>` | Clean from v3.1 |
| S-10 owner walkthrough | Done for pane, band, keyboard list, search, resume, back, other-project rows, labels, contrast |
| S-1 to S-9 on the repo | Not yet installed (P2) |

### Risks and open questions
- R-4 and R-7 retired (no title changes). New R-10 (prompt-key/band API changes) and R-11 (one bad element skips the list).
- All `U-*` answered or not needed. Parked for later phases: assign-from-list key (P4), UI smoke test (P2), title read window (P3), `/groups` name clash (P2).
- Open: Q-4 (commit signing, before P2), Q-5 (slug, before P5).

### Exit criteria (P1)
- [x] Every `U-*` is `VERIFIED`, or answered with a decision
- [x] Owner has seen the spike pane and a labeled title in `/resume`
- [x] This entry `Approved` by the owner

**P1 closed.** The spike folder was deleted at the owner's request after sign-off.
