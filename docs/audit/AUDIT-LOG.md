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

|                  |                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------- |
| **Phase**        | P1                                                                                           |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.335 to 2.1.337)                                     |
| **Source**       | Spike sessions 2026-12-03, 2026-12-05 and 2026-12-06; findings file (counts and yes/no only) |
| **Sign-off**     | **Approved by owner 2026-12-06** (in the session chat), owner                                |

### Scope

Answer every `U-*` question with a throwaway mod (`session-groups-spike`, kept outside the repo), let the owner try each variant in a separate terminal, and turn what was learned into facts, decisions and SPEC v0.3.

### Findings and evidence

| #   | Finding                                                                                                                                                        | Evidence (how to repeat)                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 1   | A pane takes keys only after a click and docks beside the transcript in fullscreen; a placed row has no keyboard focus                                         | F-45, F-52 to F-54, F-66; owner walkthrough 2026-12-05      |
| 2   | A list in the band above the prompt, driven by `ui.key` on `Prompt`, works from the keyboard at once, scrolls with the cursor and hands keys back on Esc       | F-51, F-55; spike v3, owner test 2026-12-06                 |
| 3   | Space arrives as the named key `space`                                                                                                                         | F-56; owner saw spaces go to the chat in v3                 |
| 4   | The prompt box can serve as the search field with all of Claude Code's editing; the terminal box has no selection                                              | F-58; spike v3.2, U-17 caret synced after 20 keys           |
| 5   | `$.session.load` resumes same-project chats from a key hook; refuses other projects' chats; refuses inside `command.run` but works once that hook has returned | F-57, F-64; U-5 and U-12 findings                           |
| 6   | Session metadata for 36 sessions in 4 folders reads in 51–65 ms with partial reads and no permission prompt; the title is in the tail for 18 of 36             | F-65; U-4 findings                                          |
| 7   | `/resume` rows can't be drawn by a plugin and titles are plain text; the AI title arrives after the second prompt                                              | F-59, F-60; U-9 findings; owner saw a `Documents · …` label |
| 8   | `/color` accepts eight colors plus `default`; theme keys follow the person's theme                                                                             | F-61, F-62                                                  |
| 9   | A `Button` without `key` skips the whole render, unseen by validate and `tsc`                                                                                  | F-63; spike v3.4 bug the owner reported                     |
| 10  | Commands get their arguments as one string; modules get `userConfig` as `options`                                                                              | F-67, F-68                                                  |

### Decisions

| ID         | Decision                                                  | Owner                                  | Notes                                         |
| ---------- | --------------------------------------------------------- | -------------------------------------- | --------------------------------------------- |
| D-20       | Claude Code symbols by default, emoji as a setting        | Owner                                  |                                               |
| D-21       | List shows every session, all folders, "you are here"     | Owner                                  |                                               |
| D-22       | Way back after a resume: row, notice, `/groups back`      | Owner (problem), Claude (solution)     | Accepted after the spike                      |
| D-23 / Q-6 | The list lives in the band above the prompt               | Owner                                  |                                               |
| D-24       | Label format in `/resume`                                 | Proposed                               | Superseded by D-33                            |
| D-25       | Keyboard works the moment the list opens                  | Owner (requirement), Claude (approach) | Accepted after v3                             |
| D-26       | Number keys pick within the cursor's group                | Owner                                  |                                               |
| D-27       | Only the current chat's group starts expanded             | Owner                                  |                                               |
| D-28       | Search field framed like a search box; Space types        | Owner                                  |                                               |
| D-29       | Search editing equals the prompt box's                    | Owner (requirement), Claude (approach) | Accepted after v3.2                           |
| D-30       | Claude Code's symbols and palette over emoji              | Owner                                  |                                               |
| D-31       | Contrast between groups                                   | Owner (requirement), Claude (approach) | Accepted after v3.5                           |
| D-32       | Chats can be assigned to a group by hand; rules otherwise | Owner                                  | Supersedes a SPEC non-goal                    |
| D-33       | No labels in `/resume`; titles never changed              | Owner                                  | Drops SPEC §4.7, `label_titles`, U-1–U-3, U-9 |

### Changes made

- Branch `phase/P1-spike`: `docs/SPEC.md` (v0.3), `docs/DECISIONS.md`, `docs/PLATFORM-FACTS.md`, `docs/HARNESS.md` (S-7, S-8 wording), `docs/WORKFLOW.md`, phase briefs P1 to P4, `CHANGELOG.md`, this entry.
- Spike code stayed outside the repo (`~/.claude/dev-mods/<session>/session-groups-spike/`), versions v1 to v3.5. Findings file holds counts and yes/no only; no titles or IDs entered the repo.
- A spike label left on 2 local session titles; the spike removes it on their next resume or prompt with labels off, or the owner can `/rename` them.

### Sensors run

| Sensor                           | Result                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `claude plugin validate <spike>` | Passed (directory warnings only: README, LICENSE, icon; not applicable to a spike) after every version |
| `tsc -p <spike>`                 | Clean from v3.1                                                                                        |
| S-10 owner walkthrough           | Done for pane, band, keyboard list, search, resume, back, other-project rows, labels, contrast         |
| S-1 to S-9 on the repo           | Not yet installed (P2)                                                                                 |

### Risks and open questions

- R-4 and R-7 retired (no title changes). New R-10 (prompt-key/band API changes) and R-11 (one bad element skips the list).
- All `U-*` answered or not needed. Parked for later phases: assign-from-list key (P4), UI smoke test (P2), title read window (P3), `/groups` name clash (P2).
- Open: Q-4 (commit signing, before P2), Q-5 (slug, before P5).

### Exit criteria (P1)

- [x] Every `U-*` is `VERIFIED`, or answered with a decision
- [x] Owner has seen the spike pane and a labeled title in `/resume`
- [x] This entry `Approved` by the owner

**P1 closed.** The spike folder was deleted at the owner's request after sign-off.

---

## A-003 · 2026-12-07 · P2 skeleton and sensors

|                  |                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------- |
| **Phase**        | P2                                                                                           |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.337)                                                |
| **Source**       | Session 2026-12-06 to 2026-12-07; branch `phase/P2-skeleton`; GitHub Actions run 47810331190 |
| **Sign-off**     | **Approved by owner 2026-12-07** (in the session chat), owner                                |

### Scope

Build an empty but valid plugin and install sensors S-1 to S-4 so every later change is checked from its first line; set up commit signing (Q-4).

### Findings and evidence

| #   | Finding                                                                                                                                    | Evidence (how to repeat)                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| 1   | Claude Code lays its API types only when an interactive session loads the plugin from a folder it hot-reloads; `claude -p` and CI never do | F-69; owner ran `claude --plugin-dir ~/Documents/session-groups` |
| 2   | `claude plugin validate` type-checks module and tests as strictly as our `tsc`, but reports type errors as warnings and passes             | F-77; probe module in a copy of the repo                         |
| 3   | In CI, Claude Code installs from npm and `validate`/`test` run with no login; a first interactive run stops at onboarding                  | F-78; empty-`HOME` runs and Actions run 47810331190              |
| 4   | A `Button`'s address is its key, else label, else a one-string child; only a Button with none of these skips the render hook               | F-74 refines F-63; `claude plugin test .` with each form         |
| 5   | In tests, a throwing plugin render hook fails `mount`; a throwing test hook is skipped                                                     | F-75                                                             |
| 6   | Test-kit details: events need an answer from the test; `keepsBeneath` vs `find`; no `console` type                                         | F-76                                                             |
| 7   | Local `validate --profile directory` raises nothing for `package.json` or a lockfile; a root `CLAUDE.md` gets a warning                    | F-72, F-70                                                       |

### Decisions

| ID         | Decision                                                                   | Owner                                 | Notes                                                                                                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-34 / Q-4 | Commits and tags signed with the owner's SSH key; signing on for this repo | Owner                                 | Owner set it up step by step. GitHub reports the pushed commits as `unknown_key` (not verified): the owner confirmed the key is registered as an authentication key only; it must also be added as a signing key. Open after sign-off |
| D-35       | TypeScript pinned in `package.json`, no lockfile                           | Owner (chose Claude's recommendation) |                                                                                                                                                                                                                                       |
| D-36       | S-1 fails on validate's type errors; in CI it stands in for `tsc`          | Owner (chose Claude's proposal)       | Accepted 2026-12-07                                                                                                                                                                                                                   |

### Disagreements and owner overrides

- The first P2 commit (`36ded3f`) has **no `Co-Authored-By: Claude` trailer** and an animal-themed summary, at the owner's request, although CLAUDE.md rule 8 asks for the trailer. Claude pointed out the conflict; the owner said it applies to that commit only. The rule stands; every later commit has the trailer.
- The owner asked Claude to commit directly from task 3 on without showing each message first; pushes still need the owner's go-ahead (the owner approved the one push of this branch).

### Changes made

- Branch `phase/P2-skeleton`: `.claude-plugin/plugin.json`, `hooks/` (empty module, domain folders with READMEs), `types/index.d.ts`, `tsconfig.json`, `package.json`, `.npmrc`, `tests/` (skeleton and terminal UI smoke tests), `scripts/check-boundaries.sh` (S-4), `scripts/sensors.sh`, `scripts/git-hooks/pre-commit`, `.github/workflows/sensors.yml`; docs: CLAUDE.md (setup, layout), DECISIONS (D-34 to D-36, Q-4), PLATFORM-FACTS (F-69 to F-78), HARNESS (changelog, S-1), AUTHORS, WORKFLOW, P2 brief, CHANGELOG, this entry.
- Outside the repo, on the owner's machine (owner actions, guided): SSH key added on GitHub; repo-local git signing config; passphrase saved in the macOS keychain; a line in `~/.zshrc` loading the key at login; `core.hooksPath` set for this clone.

### Sensors run

| Sensor                                    | Result                                                                                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1 `claude plugin validate .`            | Passes with warnings: root `CLAUDE.md` (F-70), no icon (P5), no install line in README (P5); no type errors                                                                   |
| S-2 `npx tsc -p .`                        | Clean (TypeScript 7.0.2); skipped in CI by design (D-36)                                                                                                                      |
| S-3 `claude plugin test .`                | 3 pass                                                                                                                                                                        |
| S-4 `sh scripts/check-boundaries.sh`      | Passes; every rule broken on purpose and caught, plus 12 bypasses found by S-9                                                                                                |
| Pre-commit hook                           | Refused a staged `any`; refused a commit with unstaged changes                                                                                                                |
| CI                                        | Green on `ubuntu-latest` (run 47810331190)                                                                                                                                    |
| S-9 `/code-review` of the branch | 7 findings. 6 fixed in one commit, each with a test that fails when its fix is undone (checked): 1 important (a store refusal that closed the new-group name or a rename left the name in the prompt box, so the next key turned it into the search) and 5 minor (a digit with no chat to pick was swallowed, so a search couldn't start with one; `/groups back` without the chat's project tried a load another project's chat can't take, and blamed a busy Claude; the toast promised a way back the store hadn't saved; a 5-row band with a notice and the bar drew 8 rows; with `HOME=/` every folder read as `~`). 1 not a defect: keys on a row's styled runs; the engine is not React and keeps no keys on nested `Text` (the drawn tree shows none), so there is nothing to warn about |

### Risks and open questions

- GitHub signature verification (`unknown_key`): the owner adds the key as a _Signing Key_ on GitHub; the owner signed off P2 with this still open.
- Parked in the P2 brief: icon (P5), out-of-date README, `$.process` in S-4, plugin in a subfolder (before P5).
- `/groups` name clash (F-67) can't be checked until a phase registers the command; carried to the phase that does.
- S-4 is a text search: a destructuring split over several lines can still pass it; the S-9 review is the backstop.

### Exit criteria (P2)

- [x] `claude plugin validate .`, `npx tsc -p .`, `claude plugin test .`, `sh scripts/check-boundaries.sh` all pass
- [x] Deliberate-break check done for every S-4 rule
- [x] Plugin loads in a real session with `claude --plugin-dir .` and does nothing visible
- [x] This entry `Approved` by the owner

**P2 closed.**

---

## A-004 · 2026-12-08 · P3 domain: sessions, rules, store, commands

|                  |                                                             |
| ---------------- | ----------------------------------------------------------- |
| **Phase**        | P3                                                          |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.337, then 2.1.339) |
| **Source**       | Sessions 2026-12-07 to 2026-12-08; branch `phase/P3-domain` |
| **Sign-off**     | **Approved by owner 08/12/26**                              |

### Scope

Build the plugin's domain with text output only: read session metadata, match sessions to groups by rules, keep groups in the store, and the `/groups` commands; add sensors S-5 (privacy) and S-6 (format drift); owner walkthrough in a real session.

### Findings and evidence

| #   | Finding                                                                                                                                   | Evidence (how to repeat)                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | `$.store` is untyped JSON shared by every session; versions are one counter for the whole store, and a stale `ifVersion` write is refused | F-79, F-86; `tests/store.test.ts`                                                   |
| 2   | Session files: 30 record types; folder and branch only on user/assistant/system/attachment records; titles in `ai-title`/`custom-title`   | F-80; synthetic samples in `tests/fixtures/` (never copied from a real `~/.claude`) |
| 3   | In tests nothing answers `$.fs`, `session.id` or the AskUserQuestion dialog; built-ins such as `JSON` are frozen                          | F-81, F-85, F-89                                                                    |
| 4   | Plugin settings folder is the project's, not Claude Code's: the reader uses `CLAUDE_CONFIG_DIR` or `HOME`                                 | F-84                                                                                |
| 5   | No command contains "group" among the 71 `$.command.list()` gives; one `/groups` in the owner's suggestions                               | F-87; walkthrough                                                                   |
| 6   | `validate` counts a `command.run` hook as answering its own command only with literal names                                               | F-88                                                                                |
| 7   | `$.ui.ask` works from a command in a real session                                                                                         | F-89; walkthrough, `/groups delete Work`                                            |
| 8   | The store is a plain JSON file Claude's own tools can read; command text stays out of the model                                           | F-90; walkthrough                                                                   |
| 9   | Command text is drawn as markdown and honours backslash escapes                                                                           | F-91; walkthrough, `*Kotar*` before and after `9563ff6`                             |

### Decisions

| ID   | Decision                                                                                                                                                                         | Owner                           | Notes                                                         |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------------------------------------------- |
| D-37 | The store keeps groups, rules, assignments and the way-back pointer; never collapse state                                                                                        | Owner (chose Claude's proposal) | Accepted 2026-12-07                                           |
| D-38 | New groups get a soft `default` color, first in the palette                                                                                                                      | Owner                           | Name and drawing proposed by Claude; drawing to confirm in P4 |
| D-03 | Superseded by D-32                                                                                                                                                               | Owner                           |                                                               |
| —    | R-RULE-2 as written; `~` expands only in folder patterns; quotes for names with spaces; delete asks with `$.ui.ask`; `back` parked for P4; one-level scanner and its limits (T2) | Owner                           | Recorded in SPEC v0.3.3 and the P3 brief                      |

### Disagreements and owner overrides

- None. The owner turned Claude's "optional color" proposal into a default color (D-38).

### Changes made

- Branch `phase/P3-domain`, 14 commits: `hooks/sessions/` (scanner, reader), `hooks/rules/`, `hooks/store/`, `hooks/commands/` (parse, run, markdown), `hooks/register.tsx`, `types/index.d.ts`; `tests/` (fixtures, fake fs and store, `startPlugin`, 76 tests); `scripts/check-privacy.sh`, `scripts/sensors.sh`; docs: SPEC v0.3.3, DECISIONS, PLATFORM-FACTS (F-79 to F-91), HARNESS, CLAUDE.md, WORKFLOW, P3 brief, CHANGELOG, this entry.
- Outside the repo: the owner's test groups in the plugin's store on their machine.

### Sensors run

| Sensor                                    | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-1 `claude plugin validate .`            | Passes with the known warnings; `/groups` hook "answers its own command"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| S-2 `npx tsc -p .`                        | Clean                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| S-3 `claude plugin test .`                | 76 pass                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| S-4 boundaries                            | 6 rules pass                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| S-5 privacy                               | 4 static rules and 6 tests pass; sentinel never in output, store or command text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| S-6 format drift                          | 6 tests pass                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Deliberate breaks                         | Every task's checks broken on purpose and caught; one miss (`unassign` on another chat) closed by a stronger test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| S-9 `/code-review` (medium) of the branch | 7 findings, all fixed in one commit, each with a test that fails when the fix is undone: 3 important (a rule pattern with a word opening an unclosed quote was refused; delete acted on the group name, not the confirmed group, after a long dialog; a first record longer than the head lost the folder, and a line starting exactly at the tail cut was dropped) and 4 minor (a versioned store read that met the lock gave up at once; `$` patterns in an example; overview rows that markdown could read as code; a toast that blamed a name clash). The reviewer's apostrophe example (`Bob's*`) already worked; the real case was a word starting with a quote |

### Steering loop

An engine call no test answered broke tests twice (`$.fs` in task 1; `session.id` and the dialog in task 7). Guide added: `tests/fixtures/README.md` points every plugin test to `startPlugin`, which answers them all.

### Risks and open questions

- CLI 2.1.339 vs types, facts and CI on 2.1.337 (parked: align at a phase start).
- Duplicate rules accepted (parked, owner to decide); untitled chats and `HEAD` noise (P4 design).
- S-4 and S-5 static rules are text searches; the S-9 review is the backstop.

### Exit criteria (P3)

- [x] Every R-SES, R-RULE, R-GRP, R-CMD rule has a passing test named after it
- [x] S-5 and S-6 pass
- [x] Owner walkthrough done
- [ ] This entry approved by the owner

## A-005 · 2026-12-08 · P4 experience: the /groups list

|                  |                                                                    |
| ---------------- | ------------------------------------------------------------------ |
| **Phase**        | P4 (and the P3 changes made after A-004 was signed)                |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.339)                      |
| **Source**       | Session 2026-12-08; branch `phase/P4-experience`                   |
| **Sign-off**     | **Approved by owner 2026-12-08** (in the session chat), owner      |

### Scope

Build the `/groups` list in the band above the prompt (tasks 1–4, 6), a key to assign a chat from inside it (task 5), and sensors S-7 (approved snapshots) and S-8 (performance). The owner walkthrough (task 9) was done on 2026-12-08: everything worked. The snapshot approvals, the S-9 review and this sign-off are still to come.

### Changes after A-004 was signed (P3, on `main`)

- D-39: a rule the group already has is refused (R-RULE-9, SPEC v0.3.4), `c05559d`.
- Checks pinned to Claude Code 2.1.339, types and CI aligned, `ec25ca0`.
- D-40: comparisons with other products dropped from the project's description; history rewritten and the repository recreated, `9257d7b`.
- P3 merged into `main` as `2abb7fb` (signed, not pushed).

### Findings and evidence

| #   | Finding                                                                                                                           | Evidence (how to repeat)                          |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1   | The test kit can't raise a prompt key or a box edit, and can't fake a successful `session.load`; decisions moved to pure functions | F-92; `tests/list.test.tsx`                       |
| 2   | `validate` refuses `$` passed to a method in any imported file; plain functions pass                                              | F-93; the list rewritten as module functions      |
| 3   | `validate` warns a `ui.key` hook on the prompt "may take Enter"; the README must say so (P5)                                       | F-94                                              |
| 4   | An unbound `Ctrl+X` chord ending in a letter reaches `ui.key` whole                                                                | F-95; types doc; walkthrough to confirm           |
| 5   | Grouping 1,000 sessions took ~10 ms and ran twice per key; done once per open list now                                            | S-8 (`tests/performance.test.ts`)                  |
| 6   | S-4's private-path check reads the synthetic `/synthetic/home/…` as a home path; snapshots store it as `<HOME>`                     | `sh scripts/check-boundaries.sh` before `b0e8288` |
| 7   | Chats started outside a git repository record `gitBranch: "HEAD"`, even after moving into one                                    | F-96                                              |

### Decisions

| ID   | Decision                                                                           | Owner                | Notes                                      |
| ---- | ---------------------------------------------------------------------------------- | -------------------- | ------------------------------------------ |
| D-41 | `Ctrl+X X` opens a group picker on the chat under the cursor                         | Owner (Claude proposed `Ctrl+X G`) | `Ctrl+X G` worked in a real session; owner chose `Ctrl+X X`, fallback `G` if it clashes |
| —    | `HEAD` is no branch; chats without a title read "Untitled" (SPEC v0.3.6)            | Owner                | From the owner's first look at the list    |
| D-42 | Mark several chats (`Ctrl+X M`, `Shift+↑↓`); move them, take them out of their groups, or make a new group for them | Owner (chose among Claude's options) | Chats are never deleted (rule 5, no API); "copy" is a move |
| D-43 | Space (search empty) shows an actions bar that stays: M mark, X group, N new group | Owner (chose Claude's recommendation) | A notice after a lone `Ctrl+X` isn't possible (F-97) |
| D-44 | D deletes from the list: a group after D again, or chats out of their groups | Owner (Claude proposed the per-target meaning) | Chats never deleted; Ungrouped can't be. Chats part superseded by D-45 |
| D-45 | The bar has a chat level (M, X, N) and a group level (C color, R rename, D delete) | Owner (Claude drew it up; owner added R) | Out-of-group only in X's picker; Ungrouped has none |
| —    | SPEC v0.3.5: `/groups` alone opens the list; the text overview is gone              | Brief (task 1)       | Follows from SPEC v0.3 §4.6               |
| —    | Pink → `magentaBright`, purple → `magenta` in the terminal                           | Claude, to confirm   | No fact maps them; owner checks by eye     |

### Disagreements and owner overrides

- The owner chose `Ctrl+X X` over Claude's `Ctrl+X G`, knowing it is Claude Code's close-pane chord; `G` is the fallback (D-41).
- The owner asked to delete chats from the list; Claude explained it can't (rule 5, no API) and the owner chose "out of the group" instead (D-42).
- The owner found the `Ctrl+X` chords hard and asked for a notice after `Ctrl+X`, as Claude Code shows after `Ctrl+C`; Claude explained a plugin can't see a lone `Ctrl+X` (F-97), and the owner chose a Space menu instead (D-43).
- After the walkthrough the owner split the bar into a chat level and a group level, moving D to groups and adding C color and R rename (D-45).

### Changes made

- Branch `phase/P4-experience`, 13 commits, merged into `main`: `hooks/ui/` (model, lines, draw, list), `hooks/commands/back.ts`, `hooks/sessions/resume.ts`, `hooks/sessions/read.ts` (project of a session), `hooks/store/config.ts` (`assignById`), `hooks/register.tsx`; tests (`list`, `snapshots`, `performance`, fixtures `band`, `list-data`); `scripts/sensors.sh` (S-7, S-8); docs: SPEC v0.3.5, DECISIONS (D-41), PLATFORM-FACTS (F-92 to F-95), HARNESS, CLAUDE.md, WORKFLOW, P4 brief, CHANGELOG, this entry.
- Outside the repo: nothing.

### Sensors run

| Sensor                         | Result                                                                                               |
| ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| S-1 `claude plugin validate .` | Passes with warnings (F-94 among them)                                                                |
| S-2 `npx tsc -p .`             | Clean                                                                                                |
| S-3 `claude plugin test .`     | 129 pass                                                                                             |
| S-4 boundaries                 | Passes                                                                                               |
| S-5 privacy                    | Passes; new test: nothing the list draws over every sample holds the sentinel                         |
| S-6 format drift               | Passes                                                                                               |
| S-7 approved output            | 20 snapshots match, all approved by the owner on 2026-12-08 |
| S-8 performance                | Key p95 1–2 ms (budget 50 ms) over 1,000 sessions; `/groups` open 0.24 s (budget 1.5 s)              |
| S-9 `/code-review`             | Not yet run: after the walkthrough fixes                                                             |

### Steering loop

No mistake repeated in this session. The two `validate` refusals of `$` passed to a method were one cause (F-93), now a fact.

### Risks and open questions

- Covered by the walkthrough, still untestable in the kit (F-92): a real key at the prompt, the box painted, a successful resume and its toast, whether `/` typed as search opens Claude Code's command menu, the draft after a load. All in the walkthrough.
- `Ctrl+X X` is also Claude Code's close-pane chord (F-95): it may not arrive, or may close a pane; `Ctrl+X G` is the agreed fallback. Either can be taken by a later Claude Code binding or the person's keybindings (F-95); `/groups add` stays as the fallback.

### Exit criteria (P4)

- [x] Every R-PNL, R-CLR, R-SET rule and R-RULE-8 has a passing test (resume success only up to the load, F-92)
- [x] Snapshots approved by owner (20, 2026-12-08)
- [x] R-PERF-1 and R-PERF-2 met
- [x] Owner walkthrough done (2026-12-08: "está perfecto")
- [x] This entry signed off (owner, 2026-12-08)

## A-006 · 2026-12-08 · P5 start: directory guidance, slug, plugin folder

|                  |                                                          |
| ---------------- | -------------------------------------------------------- |
| **Phase**        | P5                                                       |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.339)            |
| **Source**       | Session 2026-12-08; branch `phase/P5-submission`         |
| **Sign-off**     | **Approved by owner 2026-12-08** (in the session chat)   |

### Scope

P5 tasks 1 (re-check the directory's guidance) and 2 (confirm the slug), and the subfolder question parked since P2. This is a working entry, not a gate: P5's gate entry comes with the submission.

### Findings and evidence

| #   | Finding | Evidence (how to repeat) |
| --- | ------- | ------------------------ |
| 1   | The directory's checklist, submit and platform-support pages moved to `claude.com/docs/plugins/*.md` | F-98 |
| 2   | New blocks (system files, look-alike names, hook command paths), validation limits, and new holds (registry configs such as `.npmrc`) | F-99 to F-102; the checklist page |
| 3   | The directory reads `icon`, `documentationUrl`, `supportUrl`, `privacyPolicyUrl`, `termsOfServiceUrl` from `plugin.json` | F-103 |
| 4   | No directory page now calls the slug immutable; the marketplace README does. Treated as fixed | F-106 |
| 5   | `claude plugin test` needs the mod in the folder it runs on, so tests ship inside the plugin | F-111 |
| 6   | The Software Directory Policy and Terms were not read: the fetch was refused by the session's permission mode | F-110 |

### Decisions

| ID   | Decision | Owner | Notes |
| ---- | -------- | ----- | ----- |
| D-10 | Slug `session-groups` accepted (Q-5 closed) | Owner | Confirmed in the session chat |
| D-46 | The plugin is the `plugin/` folder; development files stay at the root | Owner (Claude recommended it) | Folder fixed at submission (F-34); guarded by S4-7, S4-8 |
| D-47 | The directory icon: a five-drawer chest as an isometric cube, rainbow drawers, white background (`plugin/.claude-plugin/icon.png`) | Owner (chose the design) | Recorded in DECISIONS.md. Taken by the directory only on the first portal save |
| —    | The owner pastes the Policy and Terms | Owner | Needed before task 9. Policy pasted 2026-12-08 (F-112 to F-114); Terms still to come |

### Changes made

- `d56ebf1` facts F-98 to F-110; `b7becd4` slug confirmed; `34a4f48` plugin moved to `plugin/`, sensors and docs repointed, S4-7 and S4-8 added; session-close commit (F-111, brief, this entry, CHANGELOG).
- Icon (uncommitted): `plugin/.claude-plugin/icon.png` copied from the owner's chosen design (1024 × 1024 RGB PNG, 65 KB). `claude plugin validate .` (run in `plugin/`) passes with no `ICON_MISSING`. Source and scripts are outside the repo, in the session scratchpad (`logo/`); the 2048 px version is one constant change in `iso.py` if needed.

### Sensors run

| Sensor | Result |
| ------ | ------ |
| S-1 to S-8 (`sh scripts/sensors.sh`) | Pass on every commit; S-1 warns only `ICON_MISSING` (the root `CLAUDE.md` warning is gone) |
| Deliberate breaks | S4-7 (`plugin/package.json`) and S4-8 (edited `plugin/LICENSE`) fired; after the move, S4-1, S4-3, S4-4, S4-6 and S5-4 fired on planted lines, then the files were restored |
| S-4 on the first commit | Caught a contact email copied from the docs into F-105; removed before committing |

### Risks and open questions

- R-6 (slug chosen badly): closed by D-10.
- Policy and Terms unread (F-110): open until the owner pastes them.
- CI runs on the new layout only after the next push.

### Exit criteria (phase gates)

- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## A-007 · 2026-12-09 · P5 release: README, checks, version 0.1.0, tag

|                  |                                                          |
| ---------------- | -------------------------------------------------------- |
| **Phase**        | P5                                                       |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.339)            |
| **Source**       | Sessions 2026-12-08/09; branches `phase/P5-submission`, `phase/P5-review` |
| **Sign-off**     | Pending                                                  |

### Scope

P5 tasks 3 to 8 after A-006: icon, Directory Policy and Terms, README and screenshots, version 0.1.0, deliberate breaks of every sensor, the directory's view of the plugin, merge into `main` and the signed release tag. Working entry; P5's gate entry comes with the submission.

### Findings and evidence

| #   | Finding | Evidence (how to repeat) |
| --- | ------- | ------------------------ |
| 1   | Policy 1.G (chat history, conversation summaries) is broad enough to touch reading session metadata | F-112; Q-7 |
| 2   | The Terms require a vulnerability-report channel and indemnifying Anthropic | F-119 |
| 3   | Claude Code runs fully isolated in a sandbox HOME and config; its updater writes into HOME | F-115 |
| 4   | Loading the plugin with `--plugin-dir` writes `plugin/tsconfig.json`; S4-7 caught it | F-116 |
| 5   | Strict directory validation passes on a fresh clone; ~0 always-on tokens | F-117 |
| 6   | `claude plugin tag` makes unsigned tags | F-120; `git tag -v` |
| 7   | CI had never failed; it ran green on the new layout | `gh run view 48254398934` |

### Decisions

| ID   | Decision | Owner | Notes |
| ---- | -------- | ----- | ----- |
| D-47 | The directory icon | Owner | Recorded by the owner's session |
| Q-7  | Submit as is on Policy 1.G; the README states what is read | Owner | Closed |
| D-48 | Merge P5 into `main` before its gate; tag there; no throwaway failing CI branch | Owner (Claude proposed it) | Needed because the directory reads GitHub |
| —    | README examples avoid payments; "Bug fixes" by branch instead | Owner | Screenshots retaken |
| —    | GitHub private vulnerability reporting turned on | Owner asked; Claude did it | Terms' vulnerability channel (F-119) |

### Changes made

- S-9 fixes for 0.1.1: `c66ca48`, `3052198`, `5ae3dfa`, `af74c41`, `8702505`, `321b403`, `277a516` on `phase/P5-fixes`; the landing page of A-008 split into its own commit `e0af694` (the fix commits had swept it up from the shared working tree; the branch was rebuilt before any push, tree unchanged).
- Release 0.1.1 (2026-12-09): the owner approved the two caret snapshots again (`5d853de`); the landing page with the new icon committed by path from another session's work, after a privacy check (`d5ab476`); brief (`7e83c28`); `phase/P5-fixes` merged into `main` as `1d968a9` (signed); `claude plugin tag --dry-run plugin` named `session-groups--v0.1.1`, created with `git tag -s` on `1d968a9` (F-120); `main`, the branch and the tag pushed with the owner's go-ahead; GitHub verifies the tag and the merge (`valid`). The icon (`bd7cf50`, D-47) is in the tag, unlisted in the CHANGELOG by the owner's choice.
- `cc8676b` icon and Policy; `a390f73`, `9444ab3` screenshots; `36f22fa` README and `plugin.json` links; `f25c12f` 0.1.0; `2bd54ea` tasks 5–6; `3e8ba70` task 7; `f0a465b` Terms; `886083f` D-48; merge `909eab0` on `main`; tag `session-groups--v0.1.0`; `c098e32` and this entry on `phase/P5-review`.

### Sensors run

| Sensor | Result |
| ------ | ------ |
| S-1 to S-8 | Pass on every commit and on `main` after the merge |
| Deliberate breaks | 15 breaks across S-1 to S-8, S5-1 to S5-3, S4-2, S4-5 and the pre-commit hook all caught (task 5); CI mode checked locally |
| CI | Green on `phase/P5-submission` (`886083f`) and on `main` (`909eab0`), running in `plugin/` (129 tests) |
| CI (0.1.1) | Green on `phase/P5-fixes` (`7e83c28`), on `main` (`1d968a9`) and on the tag `session-groups--v0.1.1`, 140 tests |
| Strict validate (0.1.1) | `claude plugin validate --profile directory --strict plugin` passes on a fresh clone; the icon passes F-40 and F-121 |
| S-10 | Final walkthrough of the released plugin: **approved by the owner** 2026-12-09 (in the session chat) |
| S-9 | `/code-review` of `plugin/` (2026-12-09): 10 findings, all fixed on `phase/P5-fixes`, each with a test that failed before its fix: 2 important (a chat with a guessed folder got a `cd` into the guess, and the "another folder" check compared the guess with the cwd; a second Enter during a list action ran it again) and 8 minor (a newer store read as empty without saying so; a store over 4 MiB retried and reported as busy; Enter on a header while searching changed hidden state; examples with unquoted spaced names; a second caret while naming or renaming; "pick it above" during a rename; a band under 5 rows overflowed; `unrule` missing from the description). Two snapshots changed by the caret fix, set back to pending, approved again by the owner on 2026-12-09. Released as 0.1.1 |

### Risks and open questions

- Q-7's answer may be challenged in review (R-2, R-9); the README is the explanation.
- Demo tooling outside the repo; proposal pending.

### Exit criteria (phase gates)

- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## A-008 · 2026-12-09 · Icon in the repo, landing page, correction of A-006

|                  |                                                          |
| ---------------- | -------------------------------------------------------- |
| **Phase**        | P5 (landing page is outside the phase brief's tasks; see Notes in P5)  |
| **Participants** | Owner; Claude (Haiku 5.5, Claude Code 2.1.340)           |
| **Source**       | Session 2026-12-09; branch `phase/P5-fixes`              |
| **Sign-off**     | Pending                                                  |

### Scope

Close three items left open by earlier sessions: the icon in the P5 brief, the CHANGELOG entry for it, and a wrong sensor line in A-006. Add a static landing page in `site/`, outside `plugin/`, so it is not published with the plugin.

### Correction of A-006

A-006's "Sensors run" table says "S-1 warns only `ICON_MISSING`". That was wrong when written: the same entry's icon line says validate passes with no `ICON_MISSING`, and A-006 is not edited (AUDIT README rule 1). Today, `sh scripts/sensors.sh` passes all of S-1 to S-8, and `claude plugin validate plugin` reports no `ICON_MISSING`. Its only warning is about system files on disk (`.DS_Store`), which git does not commit.

### Changes made

- `site/index.html`: one page, no scripts, no external files. It uses the icon and five screenshots from `plugin/` by relative path, so it works from a double-click or from the repo root with a local server. `site/README.md` maps each claim on the page to its SPEC, README or PLATFORM-FACTS source (CLAUDE.md rule 2).
- `CLAUDE.md`: `site/` added to the layout tree.
- `CHANGELOG.md`: Unreleased entries for the icon and the landing page.
- `docs/phases/P5-submission.md`: the icon item in *Parked* marked done.
- No facts or decisions changed. The landing says the directory listing is pending, because task 9 has not been done.

### Checks

| Check | Result |
| ----- | ------ |
| `sh scripts/sensors.sh` | Passes S-1 to S-8: 136 tests, 0 failures (run with the working tree's uncommitted changes to `plugin/hooks` and `plugin/tests`, which were not made in this session) |
| `claude plugin validate plugin` | Passes; no `ICON_MISSING` |
| Privacy scan of `site/` | No `/Users/` paths, no email addresses; the only URLs are the repo's own GitHub links |
| Headless Chrome render | Page renders; icon, screenshots and layout load from `plugin/` |
| External assets | None: no scripts, fonts, CDNs or external stylesheets |

### Open

- Owner decides: the landing's language (English now, to match the README), and whether it is published (for example GitHub Pages from `site/`). Until then it runs only locally.
- Owner confirms the claim "Install from source today · Anthropic plugin directory listing: pending" on the page, and changes it when the listing is live.

### Exit criteria (phase gates)

- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## A-009 · 2026-12-13 · Directory guidance re-checked before submitting; CONTRIBUTING

|                  |                                                          |
| ---------------- | -------------------------------------------------------- |
| **Phase**        | P5 (before task 9; CONTRIBUTING is outside the brief's tasks, requested by the owner) |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.346)            |
| **Source**       | Session 2026-12-13; branch `phase/P5-fixes`              |
| **Sign-off**     | Pending                                                  |

### Scope

The owner asked to check Anthropic's current directory documentation before submitting, to avoid a refusal over format, and to add a `CONTRIBUTING.md`.

### Findings and evidence

| # | Finding | Evidence (how to repeat) |
|---|---|---|
| 1 | The released tag passes every check the docs publish | Fresh clone of `session-groups--v0.1.1`; `claude plugin validate --profile directory --strict plugin` on 2.1.346; `git ls-files plugin` (54 files, sizes, extensions); no `.gitattributes`; `git archive HEAD \| wc -c` (1.4 MB) |
| 2 | `validate` now says it applies none of the directory's own rules for mod code; only the portal's Validate does | F-122 |
| 3 | The checklist has a new result, *Refused after you submit*; a subfolder plugin is scanned alone (root `.npmrc` not read as the plugin's) | F-123 |
| 4 | The Policy (dated 2026-10-27) adds 3.I "published design guidelines for Software", not found | F-124 |
| 5 | No directory install command exists; `/plugin directory` browses it | F-126 |
| 6 | The mod needs Claude Code 2.1.333 or later (`ui.key`) and `plugin.json` doesn't say so; `engines` and `network` pass strict validate | F-127 |
| 7 | Sensors S-1 to S-8 pass on 2.1.346 | `sh scripts/sensors.sh` |

### Decisions

None taken. Four proposals for the owner are in the P5 brief's *Notes for next session* (version floor, install line, sample data for 3.D, Validate before Submit).

### Changes made

- `CONTRIBUTING.md` (new, repository root, not in `plugin/`); linked from `README.md` and `AUTHORS.md`.
- `docs/PLATFORM-FACTS.md` §2i: F-122 to F-127.
- `docs/phases/P5-submission.md`: notes and proposals; `CHANGELOG.md` *Unreleased*.
- Nothing in `plugin/` changed; the submission still tracks `session-groups--v0.1.1`.

### Sensors run

| Sensor | Result |
| ------ | ------ |
| `sh scripts/sensors.sh` | S-1 to S-8 pass (140 tests) on Claude Code 2.1.346 |

### Risks and open questions

- Mod-specific directory rules are not public (F-122); the portal's Validate report is the first place they show.
- Policy 3.D and 1.G (Q-7) remain the likeliest review questions.

### Exit criteria (phase gates)

- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## A-010 · 2026-12-13 · Version floor declared (D-49); release 0.1.2 prepared

|                  |                                                          |
| ---------------- | -------------------------------------------------------- |
| **Phase**        | P5 (before task 9)                                       |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.346)            |
| **Source**       | Session 2026-12-13; branch `phase/P5-engines`            |
| **Sign-off**     | Pending                                                  |

### Scope

The owner accepted proposal 1 of A-009: declare the oldest Claude Code version the plugin runs on. The owner also pasted the directory's "Design guidelines" page, the open point of F-124.

### Findings and evidence

| # | Finding | Evidence (how to repeat) |
|---|---|---|
| 1 | 2.1.332 can't load the mod (`"ui.key" is not an event`); 2.1.333 validates it and passes 140 of 140 tests | F-128: each version installed from npm into a scratch folder, run with a throwaway `HOME` and `CLAUDE_CONFIG_DIR` on the code of `session-groups--v0.1.1` |
| 2 | The design guidelines cover MCP Apps only, not terminal plugins | F-129 |

### Decisions

| ID | Decision | Owner | Notes |
|---|---|---|---|
| D-49 | `plugin.json` declares `engines` `>=2.1.333`; README says so; version 0.1.2 is what the submission tracks | Owner (Claude proposed) | `network` not declared |

### Changes made

- `plugin/.claude-plugin/plugin.json`: `engines`, version `0.1.2`. `plugin/README.md`: requirements line.
- `docs/SPEC.md` *Target*, `site/index.html`, `site/README.md`: the same floor.
- `docs/DECISIONS.md` D-49; `docs/PLATFORM-FACTS.md` F-128, F-129 (F-124 points to F-129); `CHANGELOG.md` `[0.1.2]`; P5 brief notes and task 9's tag.

### Sensors run

| Sensor | Result |
| ------ | ------ |
| `sh scripts/sensors.sh` | S-1 to S-8 pass (140 tests) on `cce30e6` (pre-commit hook) and on the merge `929ce3e` |
| `claude plugin validate --profile directory --strict plugin` | Passes with no warning on a fresh clone of `phase/P5-engines` |
| CI | Green on `phase/P5-fixes` (`95f9303`), `phase/P5-engines` (`cce30e6`), `main` (`929ce3e`) and the tag `session-groups--v0.1.2` |
| Tag | `session-groups--v0.1.2` on `929ce3e`, signed with `git tag -s`; GitHub: `verified: true, reason: valid` |

### Risks and open questions

- Merge, tag and push done 2026-12-13 with the owner's go-ahead; the submission (task 9) tracks `session-groups--v0.1.2`.
- Nothing keeps the floor true over time yet; a CI job on 2.1.333 would (not proposed as a decision yet).

### Exit criteria (phase gates)

- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off

## A-011 · 2026-12-15 · The portal's refusal of 0.1.2; release 0.1.3, marketplace and website

| | |
|---|---|
| **Phase** | P5 (before task 9) |
| **Participants** | Owner; Claude (Opus 5.5, Claude Code 2.1.347) |
| **Source** | Sessions 2026-12-13 and 2026-12-15; branch `phase/P5-directory-fixes` |
| **Sign-off** | Pending |

### Scope

The owner validated 0.1.2 in the portal on 2026-12-13, and then the first fixes (`8041ea5`). Both were refused. On 2026-12-13 the owner asked for nothing to be recorded yet; on 2026-12-15 they asked for the `$` finding to be fixed, tested and uploaded, for a marketplace so the plugin can be used meanwhile, for the website to be published and linked, and then for this record.

### Findings and evidence

| # | Finding | Evidence (how to repeat) |
|---|---|---|
| 1 | The directory takes mods only from Verified organizations; the owner's wasn't one on 2026-12-13. A-010 and the CHANGELOG call 0.1.2 the version submitted; it was validated and refused, never submitted | F-130 |
| 2 | `$` handed from `register.tsx` to other files blocks the mod, and no local check reports it | F-131 |
| 3 | After the fix, `validate` lists the same engine calls as before | `claude plugin validate plugin` on `8041ea5` and on `110dd15` |
| 4 | The install texts first said Claude Code asks to confirm. It does so only for a local folder; corrected in `57a4899` | F-134 |

### Decisions

| ID | Decision | Owner | Notes |
|---|---|---|---|
| D-50 | Install from this repository for now | Owner | The directory stays the goal |
| D-51 | Landing page on GitHub Pages, linked from the repository | Owner (Claude chose the host) | |
| D-52 | Only `register.tsx` touches `$` | Delegated | D-06 unchanged |
| —    | The demo tooling is not brought into the repo as `demo/`; it stays in `~/Documents/session-groups-demo/` (P5 *Parked* proposal declined, 2026-12-15) | Owner | D-35 stands; Policy 3.D's sample-data gap stays open |

### Changes made

- `8041ea5`: the simpler fixes; version `0.1.3`. `110dd15`: `$` stays in `register.tsx`, rule S4-9, S5-1 adapted, test stand-ins adapted.
- `cc90ba7`: marketplace, website workflow, READMEs and page. Its title names only the website; the merge commit `f2bd3c6` names both. `57a4899`: the install texts corrected.
- Merged into `main` as `f2bd3c6` and `7a1191b` (signed) and pushed. No tag yet.
- GitHub settings: Pages on, website link, "(In design)" dropped from the description.
- This record: CHANGELOG `[0.1.3]`, DECISIONS, PLATFORM-FACTS F-130 to F-135, SPEC §5, HARNESS, P5 brief.

### Sensors run

| Sensor | Result |
|---|---|
| `sh scripts/sensors.sh` (S-1 to S-8) | Pass, 140 tests; snapshots unchanged |
| S4-9 and S5-1 broken on purpose, 15 ways | All caught |
| CI on `main` (`7a1191b`) | Sensors and Website green |
| `claude plugin validate --profile directory --strict` on a fresh clone of `cc90ba7` | Pass, no warnings |
| Live sessions in a sandbox, synthetic chats | Install, new groups and rules, list, search, color picker, resume, `/groups back` and delete work |

### Risks and open questions

- The portal hasn't validated 0.1.3: that the `$` finding is gone is expected, not confirmed.
- `MCP_FORWARDS_CREDENTIAL_ENV` was still there in the last report and may need an appeal (F-132).
- Whether and when the organization becomes Verified is Anthropic's decision.
- 0.1.3 is in use from `main` without a tag, unlike earlier releases (WORKFLOW, *Commits and branches*); it waits for the portal.
- S-9 (code review) and S-10 (the owner's own walkthrough) have not been run on 0.1.3.

### Exit criteria (phase gates)

- [ ] Submitted; submission recorded in the audit log
- [ ] Audit entry signed off
