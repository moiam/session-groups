# Authors

## Author and maintainer

**moiam** ([github.com/moiam](https://github.com/moiam)) — project owner, author and maintainer. Defines the requirements, makes the product decisions, reviews and approves every change, and is responsible for the published plugin.

## AI assistance

This project is developed with AI assistance. **Claude** (Anthropic), through **Claude Code**, was used to research Claude Code's platform, draft specifications and documentation, and write code under the owner's direction. Every AI-assisted change is reviewed and approved by the owner before it is merged.

## How authorship is recorded

| Practice | Where | Shows |
|---|---|---|
| Copyright held by the human owner | [LICENSE](LICENSE) | Legal ownership |
| Commits authored by the owner's git identity | `git log` | Who committed and is responsible |
| `Co-Authored-By: Claude …` trailer on AI-assisted commits | Commit messages | Which work was AI-assisted |
| Signed commits and release tags (from P2, D-34) | `git log --show-signature` | The commit really came from the owner |
| Decisions marked *Owner* / *Delegated* / *Proposed* | [docs/DECISIONS.md](docs/DECISIONS.md) | The human direction behind the work |
| Owner sign-off at each phase gate | [docs/audit/AUDIT-LOG.md](docs/audit/AUDIT-LOG.md) | Human review of each stage |
| `author` field | `plugin/.claude-plugin/plugin.json` (from P2; in `plugin/` from P5, D-46) | Author shown in the directory |

## Contributors

External contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). Contributors sign off their commits (`git commit -s`, [Developer Certificate of Origin](https://developercertificate.org/)) to certify they have the right to submit the work under this project's license.
