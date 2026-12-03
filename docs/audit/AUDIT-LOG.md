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

The owner asked for an open-source Claude Code plugin that organizes terminal sessions into color-coded groups like Chrome tab groups, for Anthropic's plugin directory. The owner said **not to write code or fix technical decisions** until the design was agreed. All checks of the machine were read-only; no Claude Code files were changed.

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
- [x] Q-1 answered; initial commit `71e1252` pushed to `moiam/session-groups`
- [x] Owner approves the documents (this entry → `Approved`)
- [x] Q-3 answered

**P0 closed.**
