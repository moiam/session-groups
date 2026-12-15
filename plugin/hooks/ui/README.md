# hooks/ui

The `/groups` list in the band above the prompt: drawing, prompt keys and search mirroring (R-PNL-*, R-CLR-*, R-SET-1). May import: `rules`, `store`, `sessions`, `types/` (SPEC §5).

- `model.ts`: what the list holds, where the cursor goes, what a key does, what a resume comes to. Pure; most list tests run here, because the test kit can't raise a key at the prompt (F-92).
- `lines.ts`: the band, line by line, as styled text, fitted to the band's rows; group colors on the terminal (R-CLR-*) and emoji markers (R-SET-1). Pure; the approved snapshots (S-7) are made from it.
- `draw.tsx`: lines to elements, with the terminal's table that register.tsx hands over. No Buttons, so nothing needs an address (F-63).
- `list.ts`: the open list's state and the glue to Claude Code's events: open, draw, keys, prompt edits, resume. Plain functions over module state and a `Host`.
