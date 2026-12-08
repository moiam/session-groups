# Session Groups

> Draft: this README is rewritten before the first release (P5, task 3).

A Claude Code plugin that sorts your terminal chats into **named, color-coded groups**. Groups fill automatically from rules (project folder, git branch, chat title), and any chat can be put in a group by hand. `/groups` opens a grouped list in the band above the prompt: type to search, press **Enter** to resume a chat, and `/groups back` returns to the one you left. **Claude Code in the terminal only.**

## Privacy

Session Groups runs entirely on your machine. It reads **metadata only** from Claude Code's local session files: session ID, folder, git branch, title and last-modified time. It never reads what you or Claude wrote. While its list is open, it reads what you type in the prompt box to search, and clears it when the list closes. It stores only your group names, colors, rules, the chats you assigned by hand (by session ID) and the last chat you left, in Claude Code's storage for this plugin. It never changes your sessions or their titles. It makes no network requests.

## License

[MIT](LICENSE)
