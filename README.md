# Session Groups

> **Status: design phase (P0).** No installable plugin yet.

A Claude Code plugin that organizes your terminal chat sessions into **color-coded groups**:

- Groups fill **automatically** from rules: project folder, git branch, or session name.
- `/groups` opens a **panel** with group headers you can collapse and expand. Press **Enter** to resume a session.
- Sessions get a group label in their title (`🔵 Backend · Fix login`), so groups also show in Claude Code's built-in `/resume` list.
- Runs **entirely on your machine**. It reads session metadata only, never what you or Claude wrote.

## Where things are

The plugin itself is the [`plugin/`](plugin/) folder; its [README](plugin/README.md) is what the directory shows. Everything else here is for building it.

## Project documents

| Document | For |
|---|---|
| [docs/SPEC.md](docs/SPEC.md) | What the plugin does, rule by rule |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | How it's being built, phase by phase, and current status |
| [docs/HARNESS.md](docs/HARNESS.md) | Guides and checks that keep AI-assisted work on track |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Every decision, who made it and why |
| [docs/PLATFORM-FACTS.md](docs/PLATFORM-FACTS.md) | What Claude Code can do, with evidence |
| [docs/audit/](docs/audit/README.md) | Audit trail |
| [CLAUDE.md](CLAUDE.md) | Instructions for AI coding agents |
| [AUTHORS.md](AUTHORS.md) | Authorship and AI assistance |

## License

[MIT](LICENSE)
