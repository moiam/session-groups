# Session Groups

Sort your Claude Code chats into **named, color-coded groups**, and find and resume any of them from one keyboard-driven list.

> **Claude Code in the terminal only.** Session Groups adds nothing to Claude in the browser, the desktop or mobile apps, or Cowork.

![The /groups list: the Bug fixes and Backend groups open, each chat with its title, branch and last activity](screenshots/list.png)

## What it does

- **Groups fill themselves from rules** on the project folder, the git branch or the chat's title, and the rules apply to your past chats too.
- **Any chat can be put in a group by hand**, from a command or from the list.
- **Groups span all your projects**, each with one of `/color`'s colors.
- **`/groups` opens a list in the band above the prompt.** It works from the keyboard at once: open and close groups, type to search, press **Enter** to resume a chat, and `/groups back` takes you back to the chat you left.
- **It never changes your chats or their titles.** It only reads them.

## Requirements

- Claude Code 2.1.333 or later, in a terminal. Tested on Claude Code 2.1.339 on macOS. Native Windows isn't supported.
- Nothing else: no account, no network, no other software.

## Install

In a Claude Code session, type:

```text
/plugin install session-groups --marketplace moiam/session-groups
```

This adds the plugin's own repository as a marketplace and installs the plugin for you, in all your projects. It works at once, without a restart: type `/groups`.

To update it later: `claude plugin update session-groups@moiam`. To try it from source instead, follow *Try it from source* in the [repository's README](https://github.com/moiam/session-groups#try-it-from-source).

## Quick start

Three common ways to use it.

**1. Group chats by project.** One group per project folder; `*` matches anything, `~` is your home folder:

```text
/groups new Backend blue
/groups rule Backend folder ~/projects/api*
```

**2. Gather one kind of work from every project by branch.** All your bug fixes, whatever the project; put a name with spaces in quotes. A group made earlier comes first in the list and wins when two groups match the same chat, so a `fix/` chat in `~/projects/api` goes to Bug fixes, not Backend:

```text
/groups new "Bug fixes" red
/groups rule "Bug fixes" branch fix/*
```

![Creating two groups and their rules](screenshots/commands.png)

**3. Find a chat and go back to it.** Type `/groups`, then type part of a title, group, folder or branch. Press **Enter** on a chat of this project to resume it here. For a chat in another folder, Enter shows the command that resumes it there. `/groups back` returns to the chat you left.

![Searching for "fix" shows only the matching chats](screenshots/search.png)

You can also put one chat in a group by hand, whatever its rules say: run `/groups add Backend` in that chat, or, in the list, press **Space** on the chat and then **X**.

![The group picker: put a chat in a group by hand](screenshots/group-picker.png)

## The list

`/groups` alone opens the list. Only the group of the chat you're in is open, with the cursor on that chat.

| Key | Does |
|---|---|
| `↑` `↓` | Move the cursor |
| `Enter` | Open or close a group (while the search is empty); resume a chat |
| `←` `→` | Close or open the group (while the search is empty) |
| `Tab` | Jump to the next group |
| `1`–`9`, `0` | Pick a chat in the cursor's group (while the search is empty) |
| Any text | Search titles, groups, folders and branches |
| `Space` | Show the actions for where the cursor is (while the search is empty) |
| `Esc` | Close the list |

The actions (**Space**, then a letter):

- **On a chat:** `M` mark it (or `Shift+↑↓` to mark as you move), `X` put the marked chats (or this one) in a group, or take them out of their groups, `N` make a new group for them.
- **On a group's header:** `C` color, `R` rename, `D` delete the group (it asks first). Deleting a group removes its rules and hand assignments; chats are never deleted.
- While searching, `Ctrl+X M`, `Ctrl+X X` and `Ctrl+X D` do the same.

![The actions bar at the foot of the list](screenshots/actions-bar.png)

Marks: `◆` is the chat you're in, `↗` a chat from another folder.

## Commands

| Command | Does |
|---|---|
| `/groups` | Open the list |
| `/groups new <name> [<color>]` | Make a group. Colors: `blue`, `orange`, `green`, `pink`, `cyan`, `yellow`, `purple`, `red`; none gives a soft default |
| `/groups rule <group> folder\|branch\|name <pattern>` | Add a rule. `*` matches any text, `?` one character |
| `/groups rules [<group>]` | List rules with their numbers |
| `/groups unrule <group> <number>` | Remove a rule |
| `/groups add <group>` | Put this chat in a group by hand |
| `/groups unassign` | Hand this chat back to the rules |
| `/groups back` | Go back to the chat you left |
| `/groups color <group> <color>` | Change a group's color |
| `/groups rename <group> <new-name>` | Rename a group |
| `/groups move <group> up\|down` | Move a group in the list (and in rule priority) |
| `/groups delete <group>` | Delete a group and its rules (asks first) |

Put names with spaces in quotes: `/groups rule "Mobile app" name fix*`. A chat put in a group by hand stays there before any rule; otherwise the first group whose rule matches wins, in list order. Folder and branch rules match case exactly; name rules ignore case.

## Settings

One option, `marker_style`: `symbols` (default) draws a colored `●` like Claude Code's own; `emoji` uses colored emoji instead. `claude plugin configure session-groups` shows it.

## Privacy and your data

Session Groups runs entirely on your machine. It reads **metadata only** from Claude Code's local session files: session ID, folder, git branch, title and last-modified time. It never reads what you or Claude wrote. While its list is open, it reads what you type in the prompt box to search, and clears it when the list closes. It stores only your group names, colors, rules, the chats you assigned by hand (by session ID) and the last chat you left, in Claude Code's storage for this plugin. It never changes your sessions or their titles. It makes no network requests.

In detail:

- **What it reads.** The session files under `~/.claude/projects/` (or `$CLAUDE_CONFIG_DIR/projects/`). Of each file it reads only the folder, the branch and the title records (the name you gave the chat with `/rename`, else the title Claude Code generated), and the file's modification time. Lines holding messages, tool calls or attachments are skipped before they are parsed. It doesn't read Claude's memory or any other file.
- **What it stores.** One JSON file of the plugin's, in Claude Code's plugin storage under `~/.claude/plugins/store/`. It holds no message text and no titles. Other programs on your machine can read it, Claude included if you ask it to.
- **What it shows to Claude.** Nothing. `/groups` answers only to you; its text is not sent to the model.
- **The prompt box.** While the list is open it takes the keys you type at the prompt, Enter included, to drive the list; Esc gives them back.
- **What it hooks in Claude Code.** When a session starts, it adds the `/groups` command. It answers the running of its own `/groups` command only, never another command's, and doesn't change how any command runs. While its list is open, it draws the list in the band above the prompt and takes the prompt's keys and edits to drive and search it; while the list is closed, those hooks pass everything on to Claude Code unchanged.
- **How long.** Until you delete the groups or the storage file (see *Uninstall*).
- **Network.** None. No telemetry, no updates of its own, no accounts.

## Limits

- **Terminal only** (see the top of this page).
- **Enter resumes chats of the current project only.** Claude Code resumes a chat in place only within its project; for a chat elsewhere, the list shows the command to run there.
- **Not while Claude is answering.** While a turn runs, Enter can't resume a chat; the list says so. Try again when the turn ends.
- **Titles are Claude Code's.** A chat shows the name you gave it with `/rename`, else Claude Code's generated title, else "Untitled". The plugin never sets one.
- **Claude Code's session format isn't documented.** If it changes, the plugin skips what it can't read instead of failing, and may show fewer details until it's updated.

## Troubleshooting

- **`/groups` is unknown.** Check that the plugin is installed and enabled (`claude plugin list`). If another plugin already uses the name, Session Groups shows "Session Groups could not add the /groups command."
- **The list is empty or says there are no groups.** Make a group and a rule (`/groups new`, `/groups rule`), or put a chat in a group by hand (`/groups add`).
- **A chat is in the wrong group.** A hand assignment wins over rules (`/groups unassign` removes it); then groups are tried in list order (`/groups move`). `/groups rules` lists every rule.
- **Enter shows a command instead of resuming.** That chat belongs to another folder; run the command there.
- **A `Ctrl+X` key does nothing.** Your own keybindings or a newer Claude Code may use it. Use the actions bar (Space) instead.
- **Two colors look alike.** Terminal colors follow your terminal's theme; pick colors further apart with `/groups color`.

## Uninstall

```sh
claude plugin uninstall session-groups
```

Your groups and rules are kept in Claude Code's plugin storage. To remove them too, delete the plugin's file in `~/.claude/plugins/store/` (its name starts with `session-groups`). Your chats are untouched either way.

## Support

Questions and problems: [GitHub issues](https://github.com/moiam/session-groups/issues). Security concerns: report them privately through the repository's **Security** tab ("Report a vulnerability").

## How it's made

Session Groups is written by [moiam](https://github.com/moiam) with AI assistance: Claude, through Claude Code, helped research the platform and write the code and documentation, and every change was reviewed and approved by the author. See [AUTHORS.md](https://github.com/moiam/session-groups/blob/main/AUTHORS.md).

## License

[MIT](LICENSE)
