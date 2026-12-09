// Claude Code draws a command's text as markdown (CommandOutput.text in the
// types; seen in the owner walkthrough: `*Kotar*` showed as italic Kotar).
// The plugin's text uses no markdown on purpose, so every character markdown
// could act on is escaped with a backslash: patterns, names and titles then
// show exactly as typed. Pure.

const ACTIVE = /[\\`*_[\]<>~|#]/g

/** The text, escaped so that a markdown renderer shows it as is. */
export function plainText(text: string): string {
  return text.replace(ACTIVE, (c) => `\\${c}`)
}
