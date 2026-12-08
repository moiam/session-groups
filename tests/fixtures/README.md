# Test fixtures

Synthetic Claude Code session files for the session reader's tests (P3) and sensors S-5 and S-6. Nothing here is copied from a real `~/.claude` (CLAUDE.md rule 4).

- `records.ts` builds one record of each type Claude Code writes (PLATFORM-FACTS F-80). Every record the reader must not read holds `SENTINEL-CONTENT-MUST-NOT-LEAK`; title records never do.
- `sessions.ts` puts them together into scenarios, one per rule and fallback, each with the result the reader must return or why it must skip the file.
- `fake-fs.ts` serves the samples to the plugin's `$.fs` under `claude plugin test`, where nothing else answers it (F-81), and logs every read.

The samples are code, not `.jsonl` files, because a test can import only code (F-82). Large files are built in memory, so no file in the plugin folder grows past the directory's 256 KiB limit (C-9).

## Running the plugin in a test

Use `startPlugin($, on, { tree })` from `plugin.ts`. Nothing beneath the plugin answers its engine calls in a test (F-81, F-89), and a call nobody answers fails the test with a message about the kit, not about the plugin. `startPlugin` answers them all: `$.fs` from a fake tree, the store and the environment, `session.id`, `command.register`, toasts and the AskUserQuestion dialog. When the plugin starts calling something new, answer it there first.
