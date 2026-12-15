// Session metadata reader (SPEC §4.4, R-SES-1 to R-SES-5, R-PERF-3).
//
// The only code that knows Claude Code's session-file format. It reads the
// metadata the list needs (ID, folder, branch, title, last active) and nothing
// else: each line goes through `pickTopLevel`, which decodes six top-level
// keys and steps over message text, tool input and output, attachments and
// snapshots without decoding them. Nothing here logs, stores or shows a line.

import type { FsEntry } from 'claude-code'

import type { Session } from '../../types'
import { pickTopLevel } from './scan'

/**
 * All the reader can ask of Claude Code: list a folder, read part of a file,
 * read the two variables that say where. register.tsx makes it; nothing here can draw,
 * store, log or write (R-SES-3, S5-1).
 */
export interface SessionHost {
  fs: {
    list: (path: string) => Promise<FsEntry[]>
    read: (path: string, range: { offset: number; length: number }) => Promise<string>
  }
  env: {
    /** `$CLAUDE_CONFIG_DIR` */
    configDir: () => Promise<string | undefined>
    /** `$HOME` */
    home: () => Promise<string | undefined>
  }
}

/** Bytes read from the start of a large file: its first records hold `cwd` and `gitBranch` (F-65, F-80). */
export const HEAD_BYTES = 64 * 1024
/** Bytes read from the end of a large file: its last title records are there (F-65, F-80). */
export const TAIL_BYTES = 256 * 1024
/**
 * Most bytes read from the start when the first records are too long to hold
 * a folder in the first HEAD_BYTES (a large first record, F-80).
 */
export const MAX_HEAD_BYTES = 1024 * 1024

/** Files read at the same time. */
const PARALLEL_READS = 16

/** What Claude Code records as `gitBranch` outside a git repository (and on a detached HEAD): no branch name to show or match (F-96). */
const NO_BRANCH = 'HEAD'

/** Records that carry `cwd`, `gitBranch` and `isSidechain` (F-80). */
const PLACE_TYPES: ReadonlySet<string> = new Set(['user', 'assistant', 'system', 'attachment'])
/** Records that make a session a conversation (R-SES-4). */
const CONVERSATION_TYPES: ReadonlySet<string> = new Set(['user', 'assistant'])

export type SkipReason = 'sidechain' | 'no conversation' | 'unreadable'

export type SessionRead = { session: Session } | { skip: SkipReason }

/**
 * Claude Code's configuration folder: `$CLAUDE_CONFIG_DIR`, else `~/.claude`
 * (R-SES-1). `undefined` when neither can be known.
 */
export async function claudeConfigDir(host: SessionHost): Promise<string | undefined> {
  const custom = await host.env.configDir()
  const home = await host.env.home()
  if (custom !== undefined && custom !== '') {
    const expanded = home !== undefined && (custom === '~' || custom.startsWith('~/')) ? home + custom.slice(1) : custom

    return expanded.replace(/\/+$/, '') || '/'
  }
  if (home === undefined || home === '') return undefined

  return `${home.replace(/\/+$/, '')}/.claude`
}

/**
 * The folder a project folder's name stands for. Claude Code turns every
 * character but letters, digits and `-` into `-` (F-80), so this guess turns
 * each `-` back into `/`: `notes.v2` comes back as `notes/v2`. Used only
 * when no record holds a `cwd` (R-SES-2 fallback).
 */
export function decodeProjectFolder(name: string): string {
  return name.replace(/-/g, '/')
}

/** The project folder name Claude Code saves a folder's sessions under (F-80): exact, unlike the decoding. */
export function encodeProjectFolder(folder: string): string {
  return folder.replace(/[^A-Za-z0-9-]/g, '-')
}

/**
 * The project a session's transcript is saved under: the name of the folder
 * that holds the file, as `Session.project` names it. `undefined` for an
 * empty path (a session that keeps no transcript).
 */
export function projectOfTranscript(transcriptPath: string): string | undefined {
  const parts = transcriptPath.split('/').filter((p) => p !== '')
  parts.pop()

  return parts.pop()
}

/** The metadata in `lines`, or why the session is skipped. */
export function summarize(lines: readonly string[], isWhole: boolean, id: string, projectFolder: string, mtimeMs: number): SessionRead {
  let folder: string | undefined
  let branch: string | undefined
  let customTitle: string | undefined
  let aiTitle: string | undefined
  let isSidechain = false
  // A file read only in part is large enough to be a conversation.
  let isConversation = !isWhole

  for (const line of lines) {
    const r = pickTopLevel(line)
    // R-SES-5: a malformed line, or one with no type, is skipped.
    if (r === undefined || typeof r.type !== 'string') continue

    if (r.type === 'custom-title') {
      if (typeof r.customTitle === 'string' && r.customTitle.trim() !== '') customTitle = r.customTitle
    } else if (r.type === 'ai-title') {
      if (typeof r.aiTitle === 'string' && r.aiTitle.trim() !== '') aiTitle = r.aiTitle
    } else if (PLACE_TYPES.has(r.type)) {
      if (folder === undefined && typeof r.cwd === 'string' && r.cwd !== '') folder = r.cwd
      if (branch === undefined && typeof r.gitBranch === 'string' && r.gitBranch !== '' && r.gitBranch !== NO_BRANCH) branch = r.gitBranch
      if (r.isSidechain === true) isSidechain = true
      if (CONVERSATION_TYPES.has(r.type)) isConversation = true
    }
    // Any other type, known or not, is skipped (R-SES-3, R-SES-5).
  }

  if (isSidechain) return { skip: 'sidechain' }
  if (!isConversation) return { skip: 'no conversation' }

  const session: Session = {
    id,
    project: projectFolder,
    folder: folder ?? decodeProjectFolder(projectFolder),
    title: customTitle ?? aiTitle ?? id.slice(0, 8),
    lastActiveMs: mtimeMs,
  }
  if (folder === undefined) session.folderIsGuess = true
  if (branch !== undefined) session.branch = branch
  if (customTitle === undefined && aiTitle === undefined) session.isUntitled = true

  return { session }
}

/**
 * The lines to look at, read in part (R-PERF-3): the whole file when it is
 * small, else its first HEAD_BYTES and last TAIL_BYTES. A line cut at a range's
 * edge is dropped; one cut at the file's end is malformed and skipped later.
 */
/** The whole lines in the first `length` bytes; the last one, cut, is dropped. */
async function readHead(host: SessionHost, path: string, length: number): Promise<string[]> {
  const lines = (await host.fs.read(path, { offset: 0, length })).split('\n')
  lines.pop()

  return lines
}

function hasFolder(line: string): boolean {
  const r = pickTopLevel(line)

  return r !== undefined && typeof r.type === 'string' && PLACE_TYPES.has(r.type) && typeof r.cwd === 'string' && r.cwd !== ''
}

async function readLines(host: SessionHost, path: string, size: number): Promise<{ lines: string[]; isWhole: boolean }> {
  if (size <= HEAD_BYTES + TAIL_BYTES) {
    const text = await host.fs.read(path, { offset: 0, length: HEAD_BYTES + TAIL_BYTES })

    return { lines: text.split('\n'), isWhole: true }
  }
  // The tail starts one byte early and its first piece, cut or empty, is
  // dropped: a line that starts exactly at the cut is kept whole.
  const tailStart = size - TAIL_BYTES - 1
  const tail = (await host.fs.read(path, { offset: tailStart, length: TAIL_BYTES + 1 })).split('\n')
  tail.shift()
  // The head grows, up to MAX_HEAD_BYTES and never into the tail, while it
  // holds no whole record with a folder: a first record can be very long.
  const limit = Math.min(MAX_HEAD_BYTES, tailStart)
  let length = Math.min(HEAD_BYTES, limit)
  let head = await readHead(host, path, length)
  while (!head.some(hasFolder) && length < limit) {
    length = Math.min(length * 4, limit)
    head = await readHead(host, path, length)
  }

  return { lines: [...head, ...tail], isWhole: false }
}

/** One session file, listed as `entry` in the project folder `projectFolder`. */
export async function readSessionFile(host: SessionHost, projectsDir: string, projectFolder: string, entry: FsEntry): Promise<SessionRead> {
  const id = entry.name.slice(0, -'.jsonl'.length)
  try {
    const { lines, isWhole } = await readLines(host, `${projectsDir}/${projectFolder}/${entry.name}`, entry.size)

    return summarize(lines, isWhole, id, projectFolder, entry.mtimeMs)
  } catch {
    // Gone, unreadable or refused: skip it, never fail the list (R-SES-5).
    return { skip: 'unreadable' }
  }
}

async function listOrNothing(host: SessionHost, path: string): Promise<FsEntry[]> {
  try {
    return await host.fs.list(path)
  } catch {
    return []
  }
}

/** Runs `work` on every item, at most `limit` at a time, keeping their order. */
async function inBatches<T, R>(items: readonly T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []
  for (let i = 0; i < items.length; i += limit) out.push(...(await Promise.all(items.slice(i, i + limit).map(work))))

  return out
}

/**
 * Every session `/resume` can list, in all project folders (R-SES-1, D-21),
 * newest first. Only `projects/<folder>/<id>.jsonl` files count: subagent
 * transcripts one level deeper (F-83), links and other files are left alone.
 */
export async function readSessions(host: SessionHost, configDir: string): Promise<Session[]> {
  const projectsDir = `${configDir}/projects`
  const folders = (await listOrNothing(host, projectsDir)).filter((e) => e.kind === 'dir')
  const files: Array<{ folder: string; entry: FsEntry }> = []
  for (const listed of await inBatches(folders, PARALLEL_READS, async (f) => ({ folder: f.name, entries: await listOrNothing(host, `${projectsDir}/${f.name}`) }))) {
    for (const entry of listed.entries) {
      if (entry.kind === 'file' && !entry.isLink && entry.name.endsWith('.jsonl') && entry.name.length > '.jsonl'.length) files.push({ folder: listed.folder, entry })
    }
  }

  const reads = await inBatches(files, PARALLEL_READS, (f) => readSessionFile(host, projectsDir, f.folder, f.entry))
  const sessions: Session[] = []
  for (const r of reads) if ('session' in r) sessions.push(r.session)

  return sessions.sort((a, b) => b.lastActiveMs - a.lastActiveMs || a.id.localeCompare(b.id))
}
