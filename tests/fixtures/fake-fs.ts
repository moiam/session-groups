// A folder tree held in memory, served to the plugin's $.fs under
// `claude plugin test`. Nothing beneath a test answers $.fs (F-81), and a test
// can import only code files, so the samples are built in code and served
// here. Reads are cut by bytes, as the host cuts them (F-24), and logged, so
// tests can check what the reader asked for (R-PERF-3).

import type { EngineInterface, FsEntry, FsStat, On } from 'claude-code'

// The runtime has these; the tsconfig's `lib` (es2023, no DOM) doesn't type them.
declare const TextEncoder: { new (): { encode(text: string): Uint8Array } }
declare const TextDecoder: { new (label?: string): { decode(bytes: Uint8Array): string } }

/** The host refuses one answer over this (`$.fs.read` doc). */
export const MAX_READ_BYTES = 4 * 1024 * 1024

export interface FakeFile {
  kind: 'file'
  text: string
  mtimeMs: number
}

/** A symbolic link: listed as `other` with `isLink`, as the host lists one. */
export interface FakeLink {
  kind: 'link'
}

export type FakeNode = FakeFile | FakeLink | { kind: 'dir' }

/** Absolute path → node. Parent folders are implied. */
export type FakeTree = ReadonlyMap<string, FakeNode>

export interface ReadLogEntry {
  path: string
  offset: number | undefined
  length: number | undefined
  bytes: number
}

export interface FakeFs {
  /** Every `$.fs.read` the plugin made, in order. */
  reads: ReadLogEntry[]
  /** Every path the plugin listed. */
  lists: string[]
}

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8')

export function byteLength(text: string): number {
  return encoder.encode(text).length
}

function parentOf(path: string): string {
  const cut = path.lastIndexOf('/')

  return cut <= 0 ? '/' : path.slice(0, cut)
}

/** Every folder the tree implies, from its paths' parents. */
function folders(tree: FakeTree): Set<string> {
  const out = new Set<string>(['/'])
  for (const [path, node] of tree) {
    if (node.kind === 'dir') out.add(path)
    for (let p = parentOf(path); !out.has(p); p = parentOf(p)) out.add(p)
  }

  return out
}

function entry(name: string, node: FakeNode | undefined): FsEntry {
  if (node?.kind === 'file') return { name, kind: 'file', size: byteLength(node.text), mtimeMs: node.mtimeMs, isLink: false }
  if (node?.kind === 'link') return { name, kind: 'other', size: 0, mtimeMs: 0, isLink: true }

  return { name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false }
}

export type FsAnswer<T> = { value: T } | { deny: string }

const missing = (path: string): { deny: string } => ({ deny: `ENOENT: no such file or directory, '${path}'` })

/** What `$.fs.list(path)` answers over `tree`. */
export function listTree(tree: FakeTree, path: string): FsAnswer<FsEntry[]> {
  const dirs = folders(tree)
  if (!dirs.has(path)) return missing(path)
  const prefix = path === '/' ? '/' : `${path}/`
  const names = new Set<string>()
  for (const p of [...tree.keys(), ...dirs]) {
    if (p.startsWith(prefix) && p !== path) names.add(p.slice(prefix.length).split('/')[0] ?? '')
  }

  return { value: [...names].sort().map((name) => entry(name, tree.get(prefix + name))) }
}

/** What `$.fs.stat(path)` answers over `tree`. */
export function statTree(tree: FakeTree, path: string): FsAnswer<FsStat> {
  const node = tree.get(path)
  if (node === undefined && !folders(tree).has(path)) return missing(path)
  const { kind, size, mtimeMs } = entry('', node)

  return { value: { kind, size, mtimeMs, isLink: node?.kind === 'link' } }
}

/** What `$.fs.read(path, { offset, length })` answers over `tree`, cut by bytes. */
export function readTree(tree: FakeTree, path: string, offset?: number, length?: number): FsAnswer<string> & { bytes?: number } {
  const node = tree.get(path)
  if (node === undefined || node.kind !== 'file') return missing(path)
  const bytes = encoder.encode(node.text)
  const start = Math.min(offset ?? 0, bytes.length)
  const end = length === undefined ? bytes.length : Math.min(bytes.length, start + length)
  const slice = bytes.subarray(start, end)
  if (slice.length > MAX_READ_BYTES) return { deny: `read of ${slice.length} bytes is over 4 MiB: read by ranges`, bytes: slice.length }

  // A range that cuts a character gives U+FFFD at that edge, as the host does.
  return { value: decoder.decode(slice), bytes: slice.length }
}

/** Answers `fs.list`, `fs.stat` and `fs.read` from `tree`; anything else is missing. */
export function serveFakeFs(on: On, tree: FakeTree): FakeFs {
  const log: FakeFs = { reads: [], lists: [] }

  on('fs.list', (_, e) => {
    log.lists.push(e.path)

    return listTree(tree, e.path)
  })

  on('fs.stat', (_, e) => statTree(tree, e.path))

  on('fs.read', (_, e) => {
    const { bytes, ...answer } = readTree(tree, e.path, e.offset, e.length)
    log.reads.push({ path: e.path, offset: e.offset, length: e.length, bytes: bytes ?? 0 })

    return answer
  })

  return log
}

/**
 * A stand-in `$` with only `fs` (list, stat, read) and `env.get`, for unit
 * tests that call the reader directly. Paths in `failing` reject on read, as
 * a file removed or refused between the listing and the read would.
 */
export function fakeEngine(
  tree: FakeTree,
  env: Readonly<Record<string, string>> = {},
  failing: ReadonlySet<string> = new Set(),
): { $: EngineInterface; log: FakeFs } {
  const log: FakeFs = { reads: [], lists: [] }
  const settle = <T>(answer: FsAnswer<T>): T => {
    if ('deny' in answer) throw new Error(answer.deny)

    return answer.value
  }
  const fake = {
    fs: {
      list: async (path = '/') => {
        log.lists.push(path)

        return settle(listTree(tree, path))
      },
      stat: async (path: string) => settle(statTree(tree, path)),
      read: async (path: string, options?: { offset?: number; length?: number }) => {
        const read: FsAnswer<string> & { bytes?: number } = failing.has(path) ? missing(path) : readTree(tree, path, options?.offset, options?.length)
        const { bytes, ...answer } = read
        log.reads.push({ path, offset: options?.offset, length: options?.length, bytes: bytes ?? 0 })

        return settle(answer)
      },
    },
    env: { get: async (name: string) => env[name] },
  }

  return { $: fake as unknown as EngineInterface, log }
}
