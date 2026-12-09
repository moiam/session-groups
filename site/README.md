# Landing page

`index.html` is a single static page, with no scripts and no external files. It is not part of the plugin: `plugin/` is what the directory publishes (D-46), and this folder is not.

## View it locally

- Double-click `site/index.html`, or
- from the repo root: `python3 -m http.server 8000`, then open `http://localhost:8000/site/`.

The page loads its icon and screenshots from `../plugin/` (`plugin/.claude-plugin/icon.png`, `plugin/screenshots/*.png`), so serve it from the repo root, not from inside `site/`. If you publish this page somewhere else, copy those five PNGs next to it and change the paths.

## Where each claim comes from (CLAUDE.md rule 2)

| Claim on the page | Source |
|---|---|
| Groups fill from folder, branch and title rules, also for past chats | SPEC R-RULE-1, R-RULE-5 |
| Put one chat in a group by hand | SPEC R-RULE-8, R-PNL-12 |
| Groups span all projects | SPEC §1, R-PNL-2 |
| Colors from Claude Code's palette (`/color`) | SPEC R-CLR-1; F-62 |
| `/groups` list above the prompt, keyboard-driven; Enter resumes; `/groups back` | SPEC R-PNL-1, R-PNL-4, R-PNL-11; D-23 |
| Works in the terminal only; nothing in the browser, desktop or mobile apps | SPEC C-6; plugin/README.md |
| Reads metadata only, never message text; never changes chats or titles | SPEC R-SES-3, §1, §6 |
| Stores only groups, rules, hand assignments and the last chat left | SPEC §6; plugin/README.md "Privacy and your data" |
| No network, no account, no telemetry | SPEC C-3; sensor S-4 (rule S4-2) |
| Tested on Claude Code 2.1.339 on macOS; no native Windows | plugin/README.md; SPEC Target |
| Install from source with `claude --plugin-dir` | plugin/README.md; CLAUDE.md "Checks" |
| Not yet in the directory | WORKFLOW P5 task 9 (owner submits) |

If a claim changes, change it here and in the source it cites. Don't add a claim about Claude Code without a `PLATFORM-FACTS.md` entry.

## Privacy

No home-folder paths, emails, session IDs or other projects' names. The screenshots were taken in a sandbox with synthetic data (F-115). Sensor S-4 checks the repo for paths and emails, and this folder is covered by it.
