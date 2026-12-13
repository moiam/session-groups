# Contributing to Session Groups

Thanks for wanting to help. Session Groups is a small Claude Code plugin with strict privacy rules, so this page is mostly about keeping those rules intact. Using the plugin is covered in [plugin/README.md](plugin/README.md).

## Ways to help

- **Report a bug or ask a question:** open a [GitHub issue](https://github.com/moiam/session-groups/issues). Say what you did, what you expected, what happened, your Claude Code version (`claude --version`) and your OS. **Never paste chat text, session files or session IDs**: describe them instead.
- **Report a security problem:** don't open an issue. Use the repository's **Security** tab, "Report a vulnerability" (GitHub private vulnerability reporting).
- **Suggest a feature:** open an issue first, before writing code. Behavior is specified rule by rule in [docs/SPEC.md](docs/SPEC.md), and a change in behavior starts as a change to the spec.
- **Fix something:** small fixes (typos, a failing case with a clear rule) can go straight to a pull request.

## Ground rules

These come from [CLAUDE.md](CLAUDE.md) and are checked automatically. A pull request that breaks one can't be merged.

1. **Privacy boundary (D-06).** Only code under `plugin/hooks/sessions/` may read Claude Code's files, and it reads metadata only: folder, branch, title, session ID, modification time. Never read, log, store or show message text, tool input or output, or attachments.
2. **Read only.** Never write to Claude Code's files (`~/.claude/**`). The plugin stores its own data only in Claude Code's plugin storage (`$.store`).
3. **No network and no telemetry.** The plugin makes no network request of any kind.
4. **Synthetic test data only.** Test samples are made up, never copied from a real `~/.claude`.
5. **No private data in the repo:** no home-folder paths (write `~`), real session IDs, email addresses or tokens.
6. **Only shipping files in `plugin/` (D-46).** `plugin/` is what Anthropic's plugin directory publishes; development files (scripts, configs, docs) stay outside it.
7. **Claims about Claude Code need evidence.** A capability the code relies on is recorded in [docs/PLATFORM-FACTS.md](docs/PLATFORM-FACTS.md) with how it was checked and on which version.
8. **Decisions have owners.** Don't rewrite an entry in [docs/DECISIONS.md](docs/DECISIONS.md); propose a new one marked `Proposed` in your pull request.

## Set up

You need Claude Code (the CLI), Node.js (CI uses 22) and git.

```sh
git clone https://github.com/moiam/session-groups.git
cd session-groups
npm install                                  # TypeScript only (D-35); the plugin has no dependencies
git config core.hooksPath scripts/git-hooks  # runs the checks before each commit
git config commit.template .gitmessage
claude --plugin-dir plugin                   # once, interactively: lays Claude Code's API types (F-69)
```

Load the plugin again after each Claude Code update, so the types match your version. Loading also writes `plugin/tsconfig.json`; git ignores it, so don't commit it (F-116).

To try your change, run `claude --plugin-dir plugin` and use `/groups`. Use a throwaway set of chats if you can; never share real ones.

## Run the checks

```sh
sh scripts/sensors.sh
```

It runs checks S-1 to S-8 ([docs/HARNESS.md](docs/HARNESS.md)): `claude plugin validate`, the type check, the tests, the boundary and privacy rules, the format-drift tests, the approved snapshots and the performance limits. The pre-commit hook and CI run the same script. A change counts as done only when it passes.

- **Tests** live in `plugin/tests/` (Claude Code's test runner needs them inside the plugin) and are named after the rule they check, such as `R-RULE-3: …`. Tests named `S-5: …` to `S-8: …` are counted by the script, so don't rename or delete them.
- **Snapshots (S-7).** If your change alters what the list draws, set the changed snapshot in `plugin/tests/snapshots/list.ts` back to `approved: 'pending'`. The maintainer looks at it and approves it; a contributor never marks a snapshot approved.

## Commits

- One logical change per commit. Summary line in the imperative, under about 65 characters; the body says **why** (the diff shows what). Refer to rule IDs (`R-…`), decisions (`D-…`) and facts (`F-…`) where they apply. The `[P<n>]` prefix is the phase the work belongs to (see [docs/WORKFLOW.md](docs/WORKFLOW.md)); if you're unsure, leave it out and the maintainer adds it.
- **Sign off every commit** with `git commit -s` ([Developer Certificate of Origin](https://developercertificate.org/)): it certifies you have the right to submit the work under the project's MIT license.
- **AI-assisted work** is welcome, and is disclosed: end the commit message with a `Co-Authored-By:` trailer naming the assistant (this project uses `Co-Authored-By: Claude <noreply@anthropic.com>`). You stay responsible for every line. See [AUTHORS.md](AUTHORS.md).

## Pull requests

1. Branch from `main`.
2. Fill in the [pull request template](.github/PULL_REQUEST_TEMPLATE.md): what and why, and its checklist.
3. Update [CHANGELOG.md](CHANGELOG.md) under *Unreleased* when users would notice the change.
4. CI must be green. The maintainer reviews every change; a change to behavior is also tried in a real session before it's merged.

Releases (version, signed tag, directory submission) are made by the maintainer, as [docs/WORKFLOW.md](docs/WORKFLOW.md) describes.

## License

By contributing, you agree that your contribution is licensed under the project's [MIT License](LICENSE).
