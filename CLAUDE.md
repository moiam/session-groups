# CLAUDE.md: start here

You are working on **Session Groups**, an open-source Claude Code plugin that organizes terminal chat sessions into color-coded groups with a grouped resume panel. Target: Anthropic's plugin directory.

This file is the entry point of the project's **harness** (see [docs/HARNESS.md](docs/HARNESS.md)). The repository, not any chat, is the source of truth. A new chat must be able to continue the work from these files alone.

## Read order (every new chat)

1. This file.
2. [docs/WORKFLOW.md](docs/WORKFLOW.md): find the **current phase** in its status table.
3. The current phase brief in [docs/phases/](docs/phases/). It lists everything else to read.
4. Only what that brief names from: [SPEC](docs/SPEC.md) (what to build), [DECISIONS](docs/DECISIONS.md) (why), [PLATFORM-FACTS](docs/PLATFORM-FACTS.md) (what Claude Code can do, with evidence).

Don't read everything up front. Load more only when the brief says to.

## Hard rules

1. **Work on one phase at a time.** Do only what the current phase brief lists. Anything else goes to the brief's *Parked* list.
2. **Facts need evidence.** Never state a Claude Code capability from memory. Use [PLATFORM-FACTS.md](docs/PLATFORM-FACTS.md). If a fact is missing or `UNVERIFIED`, verify it and add it there with its evidence and version.
3. **Decisions have owners.** Don't change a decision in [DECISIONS.md](docs/DECISIONS.md). Propose a new one marked `Proposed` and ask the owner.
4. **Privacy boundary (D-06).** Only code under `hooks/sessions/` may read Claude Code's files, and it reads metadata only. Never read, log, store or display message text, tool input or output, or attachments. Test samples are synthetic, never copied from a real `~/.claude`.
5. **Never write to Claude Code's files** (`~/.claude/**` outside the plugin's own data). No network access. No telemetry.
6. **Sensors must pass** before a change counts as done (see "Checks" below and [HARNESS.md](docs/HARNESS.md)).
7. **No private data in the repo:** no home-folder paths (use `~`), real session IDs, email addresses, tokens, or names of the owner's other projects.
8. **Authorship:** commits are authored by the owner. Work Claude helped write ends with the `Co-Authored-By: Claude …` trailer. See [AUTHORS.md](AUTHORS.md).
9. **When docs and chat disagree, the docs win**, unless the owner says otherwise in the chat. Then update the docs in the same change.

## End-of-session protocol

Before ending a chat that changed anything:
1. Update the current phase brief: tick finished tasks, add *Notes for next session*.
2. Add newly verified platform facts to PLATFORM-FACTS.md.
3. Add a draft audit entry to [docs/audit/AUDIT-LOG.md](docs/audit/AUDIT-LOG.md) with `Sign-off: Pending`.
4. Update CHANGELOG.md under *Unreleased*.
5. If the steering loop applies (the same mistake happened twice), add or strengthen a guide or sensor (HARNESS.md §4).

## Checks (sensors)

*Available from Phase 2. Until then, Phase 0–1 are documents and a disposable spike.*

**One-time setup:** `npm install` (TypeScript only, D-35), then load the plugin once in an interactive session, `claude --plugin-dir plugin`, so Claude Code lays its API types in `plugin/.claude-plugin/types/` (F-69). Reload after a Claude Code update. Install the pre-commit hook: `git config core.hooksPath scripts/git-hooks`. `sh scripts/sensors.sh` runs all the checks (S-1 to S-8), as the hook and CI do.

| Command | What it checks |
|---|---|
| `claude plugin validate plugin` | Manifest, hooks module, state contract |
| `npx tsc -p .` | Types |
| `claude plugin test plugin` | Unit and UI tests |
| `sh scripts/check-boundaries.sh` | Privacy and structure rules (rules 4, 5, 7); only shipping files in `plugin/` (D-46) |
| `sh scripts/check-privacy.sh` + `tests/privacy.test.ts` | S-5: nothing read from a session reaches output, storage or a log |
| `tests/format-drift.test.ts` | S-6: the session reader survives format changes |
| `tests/snapshots.test.tsx` | S-7: what the list draws matches snapshots the owner approved (`tests/snapshots/list.ts`) |
| `tests/performance.test.ts` | S-8: a key within 50 ms at p95, the list open in < 1.5 s, over 1,000 sessions |

## Layout (from P5: the plugin is the `plugin/` folder, D-46)

Only `plugin/` is published. Development files stay outside it. Paths in rules and sensor messages (`hooks/sessions/`, `tests/`) are relative to `plugin/`.

```
plugin/                             what the directory publishes
  .claude-plugin/plugin.json        manifest
  hooks/hooks.json                  { "modules": ["./register.tsx"] }
  hooks/register.tsx                wiring only (events → domain → UI); the only file that touches `$` (S4-9)
  hooks/host.ts                     what the plugin asks of Claude Code, as a type; register.tsx makes it
  hooks/sessions/                   ONLY place that knows Claude Code's file format
  hooks/rules/                      pure rule matching, imports no other hooks/ folder
  hooks/store/                      groups, rules, assignments in $.store
  hooks/ui/                         the /groups list in the band above the prompt
  hooks/commands/                   /groups parsing
  types/index.d.ts                  $.state contract
  tests/                            synthetic samples + tests (claude plugin test needs them here)
  README.md, LICENSE                the listing's description; same LICENSE as the root (S4-8)
.claude-plugin/marketplace.json     installs the plugin from this repo: /plugin install session-groups --marketplace moiam/session-groups
tsconfig.json, package.json, .npmrc  type checking (TypeScript only, D-35)
scripts/                            sensors (e.g. check-boundaries.sh)
site/                               landing page (static HTML, not part of the plugin; see site/README.md), published by .github/workflows/pages.yml
docs/                               spec, workflow, harness, decisions, facts, phases, audit
CLAUDE.md, AGENTS.md, README.md     for people and agents working on the repo
```
