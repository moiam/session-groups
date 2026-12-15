# hooks/sessions

Reads session metadata from Claude Code's files, read-only (R-SES-*, D-06). The **only** code that may know that file format or name `projects/` and `.jsonl` paths, and it reads metadata only, never message text, tool input or output, or attachments (CLAUDE.md rule 4). May import: `types/` only; SPEC §5 gives it no dependency on other `hooks/` folders.

- `scan.ts`: `pickTopLevel(line)` decodes six top-level keys (`type`, `cwd`, `gitBranch`, `isSidechain`, `aiTitle`, `customTitle`) and steps over every other value without decoding it, so message text never becomes a string the plugin holds (R-SES-3). Its one `JSON.parse` decodes an asked key's plain value.
- `read.ts`: `readSessions(host, configDir)` lists `projects/*/*.jsonl` and reads each file in part: whole when it is at most 320 KiB, else its first 64 KiB (more, up to 1 MiB, while no whole record there gives the folder) and last 256 KiB (R-PERF-3, F-80). `claudeConfigDir(host)` gives `$CLAUDE_CONFIG_DIR` or `~/.claude` (R-SES-1). `SessionHost` is all it can ask of Claude Code: list a folder, read part of a file, and those two variables (S5-1).

Known limit: in a large file, a title set only in the middle is not seen; the last title in the tail stands (owner accepted, 2026-12-07).
