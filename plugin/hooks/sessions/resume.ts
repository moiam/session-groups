// How a session saved under another project is resumed (R-PNL-7, F-64):
// Claude Code loads only this project's sessions in place, so the list and `/groups back` show the
// command that resumes it from a terminal. Pure.

import type { Session } from '../../types'
import { encodeProjectFolder } from './read'

/** A word for a POSIX shell, in single quotes. */
export function shellQuote(text: string): string {
  return `'${text.replace(/'/g, `'\\''`)}'`
}

/** The command that resumes `s` in its own folder. */
export function resumeCommand(s: Pick<Session, 'id' | 'folder'>): string {
  return `cd ${shellQuote(s.folder)} && claude --resume ${s.id}`
}

/**
 * What to run to resume `s` from a terminal, after "To resume it, ". A folder
 * only guessed from the project name (`folderIsGuess`) may not exist (`my-app`
 * comes back as `my/app`), so it is never put in a `cd` (S-9 review).
 */
export function resumeInstruction(s: Pick<Session, 'id' | 'folder' | 'folderIsGuess'>): string {
  if (s.folderIsGuess) return `run this in the chat's own folder (Claude Code didn't record which): claude --resume ${s.id}`

  return `run: ${resumeCommand(s)}`
}

/**
 * Whether `s` was saved in `folder`. A guessed folder is compared through
 * the project name, which Claude Code encodes without loss of matches (F-80).
 */
export function isFromFolder(s: Pick<Session, 'project' | 'folder' | 'folderIsGuess'>, folder: string): boolean {
  return s.folderIsGuess ? s.project === encodeProjectFolder(folder) : s.folder === folder
}
