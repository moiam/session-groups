// How a session saved under another project is resumed (R-PNL-7, F-64):
// Claude Code loads only this project's sessions in place, so the list and `/groups back` show the
// command that resumes it from a terminal. Pure.

import type { Session } from '../../types'

/** A word for a POSIX shell, in single quotes. */
export function shellQuote(text: string): string {
  return `'${text.replace(/'/g, `'\\''`)}'`
}

/** The command that resumes `s` in its own folder. */
export function resumeCommand(s: Pick<Session, 'id' | 'folder'>): string {
  return `cd ${shellQuote(s.folder)} && claude --resume ${s.id}`
}
