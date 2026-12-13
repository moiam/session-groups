# Session Groups

> **Status: preparing the first release (P5).** The plugin works; it is being readied for Anthropic's plugin directory.

A Claude Code plugin that sorts your terminal chats into **named, color-coded groups**. Groups fill automatically from rules (project folder, git branch, chat title) or by hand, and `/groups` opens a keyboard-driven list above the prompt to search and resume any chat. It reads session metadata only, never what you or Claude wrote, and runs entirely on your machine.

**Using it:** see the plugin's README, [plugin/README.md](plugin/README.md).

## Try it from source

Needs Claude Code 2.1.333 or later, in a terminal.

```sh
git clone https://github.com/moiam/session-groups.git
claude --plugin-dir session-groups/plugin
```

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
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to report issues and contribute changes |

## License

[MIT](LICENSE)
