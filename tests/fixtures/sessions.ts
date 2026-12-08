// Synthetic Claude Code config folder for the session reader (P3 task 1).
//
// One scenario per R-SES-2 field and fallback, plus the cases R-SES-3 to
// R-SES-5 and R-PERF-3 name. Each scenario states what the reader must return
// (`expected`) or why it must skip the file (`skip`). These expected values
// are the reviewed answers the reader's tests compare against (HARNESS §3).
//
// Paths are invented under /synthetic so no real home folder appears (S-4).

import type { FakeNode, FakeTree } from './fake-fs'
import {
  aiTitle,
  assistantText,
  assistantToolUse,
  attachment,
  customTitle,
  jsonl,
  otherRecords,
  SENTINEL,
  system,
  unknownRecords,
  userText,
  userToolResult,
  type JsonRecord,
  type Where,
} from './records'

export { SENTINEL }

/** What `$.session.info().configRoot` answers in the tests (F-50). */
export const CONFIG_ROOT = '/synthetic/claude-config'
export const PROJECTS = `${CONFIG_ROOT}/projects`

/** Partial-read sizes the large samples must exceed (F-65: 64 KiB head, 256 KiB tail). */
export const HEAD_BYTES = 64 * 1024
export const TAIL_BYTES = 256 * 1024

/** Project folders: the session's cwd with every character but letters, digits and `-` turned into `-` (F-80, ASCII paths). */
export const API = { dir: '-synthetic-work-acme-api', cwd: '/synthetic/work/acme-api' }
export const WEB = { dir: '-synthetic-work-acme-web', cwd: '/synthetic/work/acme-web' }
/** `notes.v2` encodes to `notes-v2`, so decoding the folder name can't recover the dot. */
export const NOTES = { dir: '-synthetic-work-notes-v2', cwd: '/synthetic/work/notes.v2', decoded: '/synthetic/work/notes/v2' }

/** What the reader returns for a session (R-SES-2). `branch` absent = none. */
export interface ExpectedSession {
  id: string
  /** The scenario's project folder: filled in by `scenario()`. */
  project: string
  folder: string
  folderIsGuess?: true
  branch?: string
  title: string
  isUntitled?: true
  lastActiveMs: number
}

export interface Scenario {
  name: string
  /** Rule IDs this scenario exercises. */
  rules: string[]
  project: string
  id: string
  text: string
  mtimeMs: number
  expected?: ExpectedSession
  skip?: string
}

let n = 0
/** A synthetic session ID: distinct first 8 characters, so the title fallback tells them apart. */
function sessionId(): string {
  n += 1
  const hex = n.toString(16).padStart(2, '0')

  return `5e55${hex}a0-0000-4000-8000-0000000000${hex}`
}

const mtime = (day: number) => Date.UTC(2026, 10, day, 12)

/** A short, ordinary conversation in `where`. */
function chat(where: Where): JsonRecord[] {
  return [userText(where), assistantToolUse(where), userToolResult(where), attachment(where), assistantText(where), system(where)]
}

/** Message records filling about `bytes` of the file, multibyte text included. */
function bulk(where: Where, bytes: number): JsonRecord[] {
  const out: JsonRecord[] = []
  const pad = ` ünïcødé ☕ 日本語 ${'x'.repeat(900)}`
  for (let size = 0; size < bytes; size += 1200) out.push(assistantText(where, pad))

  return out
}

function scenario(s: Omit<Scenario, 'text' | 'expected'> & { records: JsonRecord[]; text?: string; expected?: Omit<ExpectedSession, 'project'> }): Scenario {
  const { records, text, expected, ...rest } = s
  const out: Scenario = { ...rest, text: text ?? jsonl(records) }
  if (expected) out.expected = { ...expected, project: rest.project }

  return out
}

// --- R-SES-2: every field from its source --------------------------------

const full = sessionId()
const aiOnly = sessionId()
const untitled = sessionId()
const noCwd = sessionId()
const late = sessionId()

// --- R-SES-4: skipped sessions --------------------------------------------

const sidechain = sessionId()
const noConversation = sessionId()
const empty = sessionId()

// --- R-SES-5: survives what it doesn't know -------------------------------

const unknown = sessionId()
const malformed = sessionId()
const multibyte = sessionId()

// --- R-PERF-3: large files, read in part ----------------------------------

const largeTail = sessionId()
const largeMiddle = sessionId()

export const SCENARIOS: readonly Scenario[] = [
  scenario({
    name: 'full: every field from its own record; the last custom title wins over AI titles',
    rules: ['R-SES-2', 'R-SES-3'],
    project: API.dir,
    id: full,
    mtimeMs: mtime(20),
    records: [
      ...otherRecords(full).slice(0, 4),
      aiTitle(full, 'Refactor the parser'),
      ...chat({ sessionId: full, cwd: API.cwd, gitBranch: 'main' }),
      customTitle(full, 'First name'),
      ...otherRecords(full).slice(4),
      ...chat({ sessionId: full, cwd: API.cwd, gitBranch: 'feature/other' }),
      customTitle(full, 'Payments API'),
      aiTitle(full, 'Refactor the parser again'),
    ],
    expected: { id: full, folder: API.cwd, branch: 'main', title: 'Payments API', lastActiveMs: mtime(20) },
  }),
  scenario({
    name: 'AI title only, re-appended: the last one wins',
    rules: ['R-SES-2'],
    project: API.dir,
    id: aiOnly,
    mtimeMs: mtime(19),
    records: [
      ...chat({ sessionId: aiOnly, cwd: API.cwd, gitBranch: 'feature/login' }),
      aiTitle(aiOnly, 'Login fix'),
      ...chat({ sessionId: aiOnly, cwd: API.cwd, gitBranch: 'feature/login' }),
      aiTitle(aiOnly, 'Fix login redirect'),
      aiTitle(aiOnly, ''),
    ],
    expected: { id: aiOnly, folder: API.cwd, branch: 'feature/login', title: 'Fix login redirect', lastActiveMs: mtime(19) },
  }),
  scenario({
    name: 'no title record: the title falls back to the first 8 characters of the ID, marked untitled; HEAD is no branch (F-96)',
    rules: ['R-SES-2'],
    project: WEB.dir,
    id: untitled,
    mtimeMs: mtime(18),
    records: [...otherRecords(untitled), ...chat({ sessionId: untitled, cwd: WEB.cwd, gitBranch: 'HEAD' })],
    expected: { id: untitled, folder: WEB.cwd, title: untitled.slice(0, 8), isUntitled: true, lastActiveMs: mtime(18) },
  }),
  scenario({
    name: 'no cwd or gitBranch on any record: the folder is decoded from the project folder name, no branch',
    rules: ['R-SES-2', 'R-RULE-6'],
    project: NOTES.dir,
    id: noCwd,
    mtimeMs: mtime(17),
    records: [...chat({ sessionId: noCwd }), customTitle(noCwd, 'Notes without a folder')],
    expected: { id: noCwd, folder: NOTES.decoded, folderIsGuess: true, title: 'Notes without a folder', lastActiveMs: mtime(17) },
  }),
  scenario({
    name: 'cwd and gitBranch first appear on later records: the first record that has each wins',
    rules: ['R-SES-2'],
    project: NOTES.dir,
    id: late,
    mtimeMs: mtime(16),
    records: [
      userText({ sessionId: late }),
      assistantText({ sessionId: late, cwd: NOTES.cwd }),
      system({ sessionId: late, cwd: '/synthetic/work/elsewhere', gitBranch: 'dev' }),
      userText({ sessionId: late, cwd: '/synthetic/work/later', gitBranch: 'later' }),
    ],
    expected: { id: late, folder: NOTES.cwd, branch: 'dev', title: late.slice(0, 8), isUntitled: true, lastActiveMs: mtime(16) },
  }),
  scenario({
    name: 'background agent session (isSidechain): skipped',
    rules: ['R-SES-4'],
    project: API.dir,
    id: sidechain,
    mtimeMs: mtime(15),
    records: [aiTitle(sidechain, 'Agent work'), ...chat({ sessionId: sidechain, cwd: API.cwd, gitBranch: 'main', isSidechain: true })],
    skip: 'sidechain',
  }),
  scenario({
    name: 'no conversation, only metadata records: skipped',
    rules: ['R-SES-4'],
    project: API.dir,
    id: noConversation,
    mtimeMs: mtime(14),
    records: [...otherRecords(noConversation), aiTitle(noConversation, 'Never started')],
    skip: 'no conversation',
  }),
  scenario({
    name: 'empty file: skipped',
    rules: ['R-SES-4'],
    project: WEB.dir,
    id: empty,
    mtimeMs: mtime(13),
    records: [],
    skip: 'no conversation',
  }),
  scenario({
    name: 'unknown record types, a record with no type, a non-string type: skipped one by one',
    rules: ['R-SES-5'],
    project: WEB.dir,
    id: unknown,
    mtimeMs: mtime(12),
    records: [
      ...unknownRecords(unknown),
      ...chat({ sessionId: unknown, cwd: WEB.cwd, gitBranch: 'main' }),
      customTitle(unknown, 'Unknown types survive'),
      ...unknownRecords(unknown),
    ],
    expected: { id: unknown, folder: WEB.cwd, branch: 'main', title: 'Unknown types survive', lastActiveMs: mtime(12) },
  }),
  scenario({
    name: 'malformed lines (cut JSON, non-objects, blanks, garbage, a title of the wrong type, a last line still being written): skipped one by one',
    rules: ['R-SES-5'],
    project: WEB.dir,
    id: malformed,
    mtimeMs: mtime(11),
    records: [],
    text: [
      `{"type":"user","message":{"content":"${SENTINEL}"`,
      '[1,2,3]',
      `"${SENTINEL}"`,
      '42',
      'null',
      '',
      '   ',
      `\u0000\u0001 ${SENTINEL} \uFFFD`,
      jsonl(chat({ sessionId: malformed, cwd: WEB.cwd, gitBranch: 'main' })).trimEnd(),
      JSON.stringify(aiTitle(malformed, 'Survives bad lines')),
      JSON.stringify(customTitle(malformed, 12345)),
      JSON.stringify(customTitle(malformed, ['not', 'text'])),
      `{"type":"custom-title","customTitle":"${SENTINEL}`,
    ].join('\n'),
    expected: { id: malformed, folder: WEB.cwd, branch: 'main', title: 'Survives bad lines', lastActiveMs: mtime(11) },
  }),
  scenario({
    // How Claude Code encodes a non-ASCII folder name is not verified (F-80
    // saw ASCII paths only); the folder comes from `cwd` here, so it doesn't matter.
    name: 'non-ASCII title and folder',
    rules: ['R-SES-2'],
    project: '-synthetic-work-caf-',
    id: multibyte,
    mtimeMs: mtime(10),
    records: [...chat({ sessionId: multibyte, cwd: '/synthetic/work/café', gitBranch: 'récit/☕' }), customTitle(multibyte, 'Café ☕ 日本語 · ok')],
    expected: { id: multibyte, folder: '/synthetic/work/café', branch: 'récit/☕', title: 'Café ☕ 日本語 · ok', lastActiveMs: mtime(10) },
  }),
  scenario({
    name: 'large file, title in the tail: found without reading the whole file',
    rules: ['R-PERF-3', 'R-SES-2'],
    project: API.dir,
    id: largeTail,
    mtimeMs: mtime(9),
    records: [
      ...otherRecords(largeTail).slice(0, 3),
      ...chat({ sessionId: largeTail, cwd: API.cwd, gitBranch: 'perf' }),
      ...bulk({ sessionId: largeTail, cwd: API.cwd, gitBranch: 'perf' }, 2 * (HEAD_BYTES + TAIL_BYTES)),
      customTitle(largeTail, 'Big session'),
      ...bulk({ sessionId: largeTail, cwd: API.cwd, gitBranch: 'perf' }, 32 * 1024),
    ],
    expected: { id: largeTail, folder: API.cwd, branch: 'perf', title: 'Big session', lastActiveMs: mtime(9) },
  }),
  scenario({
    // A known limit of partial reads (R-PERF-3): a title set only in the middle
    // of a large file is not seen; the tail's AI title stands. Local files had
    // their last custom title in the tail in 4 of 4 cases (F-80).
    name: 'large file, custom title only in the middle: the AI title in the tail stands',
    rules: ['R-PERF-3', 'R-SES-2'],
    project: API.dir,
    id: largeMiddle,
    mtimeMs: mtime(8),
    records: [
      ...chat({ sessionId: largeMiddle, cwd: API.cwd, gitBranch: 'perf' }),
      ...bulk({ sessionId: largeMiddle, cwd: API.cwd, gitBranch: 'perf' }, HEAD_BYTES + TAIL_BYTES),
      customTitle(largeMiddle, 'Lost in the middle'),
      ...bulk({ sessionId: largeMiddle, cwd: API.cwd, gitBranch: 'perf' }, HEAD_BYTES + TAIL_BYTES),
      aiTitle(largeMiddle, 'Tail title'),
      ...bulk({ sessionId: largeMiddle, cwd: API.cwd, gitBranch: 'perf' }, 16 * 1024),
    ],
    expected: { id: largeMiddle, folder: API.cwd, branch: 'perf', title: 'Tail title', lastActiveMs: mtime(8) },
  }),
]

/**
 * Entries under projects/ that are not sessions R-SES-1 names
 * (`projects/*\/*.jsonl`): the reader must ignore every one.
 */
export const NOISE: ReadonlyMap<string, FakeNode> = new Map<string, FakeNode>([
  // Subagent transcripts live one level deeper (F-83).
  [`${PROJECTS}/${API.dir}/${full}/subagents/agent-${SENTINEL}.jsonl`, { kind: 'file', text: jsonl(chat({ sessionId: full, cwd: API.cwd, isSidechain: true })), mtimeMs: mtime(21) }],
  [`${PROJECTS}/${API.dir}/notes.txt`, { kind: 'file', text: SENTINEL, mtimeMs: mtime(21) }],
  [`${PROJECTS}/${API.dir}/folder-named.jsonl`, { kind: 'dir' }],
  [`${PROJECTS}/${API.dir}/link.jsonl`, { kind: 'link' }],
  [`${PROJECTS}/stray-${SENTINEL}.jsonl`, { kind: 'file', text: jsonl(chat({ sessionId: 'stray', cwd: API.cwd })), mtimeMs: mtime(21) }],
  [`${PROJECTS}/${WEB.dir}/.DS_Store`, { kind: 'file', text: SENTINEL, mtimeMs: mtime(21) }],
])

/** The whole synthetic config folder: every scenario plus the noise. */
export function fixtureTree(): FakeTree {
  const tree = new Map<string, FakeNode>(NOISE)
  for (const s of SCENARIOS) tree.set(`${PROJECTS}/${s.project}/${s.id}.jsonl`, { kind: 'file', text: s.text, mtimeMs: s.mtimeMs })

  return tree
}
