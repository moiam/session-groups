# Landing page

`index.html` is a single static page. Its CSS (built with Tailwind CSS v3), the logo and the favicon are inlined, so they cannot go missing; the only file it loads is the screenshot `../plugin/screenshots/list.png`, at the top. The other screens on the page (Colors, How it works, In the list) are drawn in HTML from the real ones, so they stay sharp and can carry numbered notes. A small inline script handles the light/dark toggle (in the top bar, which is sticky), the copy buttons, the color swatches of the Colors section and the smooth opening of the FAQ answers. Links to other sites open in a new tab. It is not part of the plugin: `plugin/` is what the directory publishes (D-46), and this folder is not.

To rebuild the CSS after changing classes in `index.html`, run Tailwind v3 with `darkMode: 'class'` and `content` pointing at `site/index.html`, input `@tailwind base/components/utilities`, output `--minify` to a temporary file, then paste it into the first `<style>` block in `index.html`. The second `<style>` block is written by hand (the multicolor fill of the "Install the plugin" and GitHub buttons on hover, the icons in links and buttons, and the screens drawn in HTML); keep it as it is. Tailwind is not a dependency of the repo (D-35): run it from a folder outside the repo.

`assets/` holds the site's icons, copied from the logo kit (outside the repo), which is drawn from the same geometry as `plugin/.claude-plugin/icon.png`: `icon-512.png` and `apple-touch-icon.png` are the app-style icon (white square with rounded corners), and `favicon-32.png` is the favicon, with the cube cropped close to the edge so it reads in a browser tab. The page embeds two images as data: the favicon (`favicon-32.png` as is) and the logo of the top bar and footer, which is the kit's cube without a background, 128 px high (not kept in `assets/`). The official icon is unchanged.

## View it locally

- Double-click `site/index.html`, or
- from the repo root: `python3 -m http.server 8000`, then open `http://localhost:8000/site/`.

The page loads its screenshot from `../plugin/screenshots/list.png`, so serve it from the repo root, not from inside `site/`, or open it from the repo folder. Without it, the page shows no screenshot at the top.

## Published at

<https://moiam.github.io/session-groups/>, on GitHub Pages. `.github/workflows/pages.yml` publishes it on every push to `main` that changes the page or its screenshot: it copies `index.html`, `assets/` and that PNG into one folder and points the page at the copy. Nothing else of the repo is published there.

## Where each claim comes from (CLAUDE.md rule 2)

| Claim on the page | Source |
|---|---|
| Groups fill from folder, branch and title rules, also for past chats | SPEC R-RULE-1, R-RULE-5 |
| Put one chat in a group by hand | SPEC R-RULE-8, R-PNL-12 |
| Groups span all projects | SPEC §1, R-PNL-2 |
| Nine colors from Claude Code's `/color`, changed any time with `/groups color`; the color marks the group and its chats | SPEC R-CLR-1, R-CLR-3, §4.6; F-62 |
| The Colors section's sample list: its layout (`▾ ● name count`, a `▎` per chat) and that terminal shades follow the theme | SPEC R-PNL-2, R-PNL-3, R-CLR-2; `plugin/tests/snapshots/list.ts` |
| How it works: the replies to `/groups new` and `/groups rule`, as the plugin prints them | `plugin/screenshots/commands.png` |
| A rule matches folder, branch or title; `*` matches anything; past chats join too | SPEC R-RULE-1, R-RULE-2, R-RULE-5 |
| The list: search field, `◆` this chat, `❯` cursor and Enter to resume, `↗` another folder and its command | SPEC R-PNL-2, R-PNL-3, R-PNL-6, R-PNL-7, R-PNL-9; `plugin/screenshots/actions-bar.png` |
| In the list: Space shows M mark, X group, N new group; X's picker; Enter or 1–9 puts the chat there | SPEC R-PNL-12, R-PNL-13; `plugin/screenshots/actions-bar.png`, `group-picker.png` |
| Several chats marked with M or Shift+↑↓; on a header C color, R rename, D delete; deleting a group never deletes chats | SPEC R-PNL-12, R-PNL-14, R-PNL-15, R-GRP-3 |
| A chat placed by hand stays there; `/groups unassign` hands it back to the rules | SPEC R-RULE-3, R-RULE-8, §4.6 |
| `/groups` list above the prompt, keyboard-driven; Enter resumes; `/groups back` | SPEC R-PNL-1, R-PNL-4, R-PNL-11; D-23 |
| Works in the terminal only; nothing in the browser, desktop or mobile apps | SPEC C-6; plugin/README.md |
| Reads metadata only, never message text; never changes chats or titles | SPEC R-SES-3, §1, §6 |
| Stores only groups, rules, hand assignments and the last chat left | SPEC §6; plugin/README.md "Privacy and your data" |
| No network, no account, no telemetry | SPEC C-3; sensor S-4 (rule S4-2) |
| Needs Claude Code 2.1.333 or later; tested on 2.1.339 on macOS; no native Windows | plugin/README.md; SPEC Target; D-49, F-128 |
| Install with `/plugin install … --marketplace moiam/session-groups`; installs for the user, in all projects, and works without a restart | plugin/README.md; `.claude-plugin/marketplace.json`; tried on 2.1.347 in a sandbox, 2026-12-15 |
| Not yet in the directory | WORKFLOW P5 task 9 (owner submits) |

If a claim changes, change it here and in the source it cites. Don't add a claim about Claude Code without a `PLATFORM-FACTS.md` entry.

## Privacy

No home-folder paths, emails, session IDs or other projects' names. The screenshots were taken in a sandbox with synthetic data (F-115). Sensor S-4 checks the repo for paths and emails, and this folder is covered by it.
