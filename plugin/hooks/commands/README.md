# hooks/commands

Parses `/groups` and its subcommands (SPEC §4.6). May import: `rules`, `store`, `sessions`, `types/` (SPEC §5).

- `parse.ts`: splits `/groups` arguments (quotes for names with spaces; a rule's pattern is the rest of the line) into a `Command`, or a one-line error with an example (R-CMD-1). Pure.
- `run.ts`: runs a `Command` against the store, the reader and the rules engine and answers the text to show. `delete` asks first with `host.ui.ask`. `/groups` alone is not run here: register.tsx opens the list (`hooks/ui/`).
- `back.ts`: `/groups back` (R-PNL-11): answers, then loads the chat left once the command's hook has returned (F-57).
- `markdown.ts`: escapes the text for Claude Code's markdown row, so patterns and names show as typed (F-91). Pure.
