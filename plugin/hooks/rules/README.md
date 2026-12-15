# hooks/rules

Pure functions that match sessions to groups (R-RULE-*). May import: `types/` only. **Nothing from other `hooks/` folders** (SPEC §5, checked by S-4), and no `Host`: rules get plain values and return plain values, so tests need no engine.

- `match.ts`: `globMatch` (R-RULE-2, no regular expressions built from user input), `ruleMatches`, `groupOf` (manual assignment first, then first match, R-RULE-3, R-RULE-8) and `bucketSessions` (groups in position order, Ungrouped last, R-RULE-4). A `~` is expanded in folder patterns only; a folder guessed from the project folder name matches no folder rule (R-RULE-6, `Session.folderIsGuess`).
