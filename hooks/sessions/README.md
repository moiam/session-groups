# hooks/sessions

Reads session metadata from Claude Code's files, read-only (R-SES-*, D-06). The **only** code that may know that file format or name `projects/` and `.jsonl` paths, and it reads metadata only, never message text, tool input or output, or attachments (CLAUDE.md rule 4). May import: `types/` only; SPEC §5 gives it no dependency on other `hooks/` folders.
