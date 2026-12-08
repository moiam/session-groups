// Sensor S-6 (HARNESS.md §2): the session reader against the format it knows
// and against that format drifting, as it may with any Claude Code update
// (risk R-1). The format is undocumented, so the reader must degrade to its
// fallbacks (R-SES-2) and skip what it doesn't know (R-SES-5), never fail or
// leak. scripts/sensors.sh requires the tests named "S-6: …" to have run and passed.

import type { Session } from '../types'
import { expect, test } from 'claude-code/testing'

import { readSessions, summarize, type SessionRead } from '../hooks/sessions/read'
import { METADATA_KEYS } from '../hooks/sessions/scan'
import { fakeEngine, type FakeNode } from './fixtures/fake-fs'
import type { JsonRecord, JsonValue } from './fixtures/records'
import { CONFIG_ROOT, PROJECTS, SCENARIOS, SENTINEL } from './fixtures/sessions'

/**
 * What the reader depends on, by record type (F-59, F-80). If Claude Code
 * changes one of these, the reader falls back; this table is what to check
 * against a new version's files.
 */
const FORMAT: Readonly<Record<string, readonly string[]>> = {
  'custom-title': ['customTitle'],
  'ai-title': ['aiTitle'],
  user: ['cwd', 'gitBranch', 'isSidechain'],
  assistant: ['cwd', 'gitBranch', 'isSidechain'],
  system: ['cwd', 'gitBranch', 'isSidechain'],
  attachment: ['cwd', 'gitBranch', 'isSidechain'],
}

type Drift = { name: string; line: (record: JsonRecord) => string }

const plain = (r: JsonRecord) => JSON.stringify(r)

function mapRecord(f: (r: JsonRecord) => JsonRecord): (r: JsonRecord) => string {
  return (r) => JSON.stringify(f(r))
}

function without(key: string): (r: JsonRecord) => string {
  return mapRecord((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== key)))
}

function retyped(key: string, value: JsonValue): (r: JsonRecord) => string {
  return mapRecord((r) => (key in r ? { ...r, [key]: value } : r))
}

/** Changes that keep every value as it was: the result must not change. */
const SAME: Drift[] = [
  { name: 'keys in reverse order', line: mapRecord((r) => Object.fromEntries(Object.entries(r).reverse())) },
  {
    name: 'spaces around every separator',
    line: (r) => `{ ${Object.entries(r).map(([k, v]) => `${JSON.stringify(k)} : ${JSON.stringify(v)}`).join(' , ')} }`,
  },
  { name: 'CRLF line endings', line: (r) => `${plain(r)}\r` },
  { name: 'non-ASCII written as \\u escapes', line: (r) => plain(r).replace(/[\u0080-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`) },
  {
    name: 'new fields, nested ones named like ours and full of content',
    line: mapRecord((r) => ({ ...r, futureField: { type: 'custom-title', customTitle: SENTINEL, cwd: SENTINEL }, futureList: [SENTINEL, { gitBranch: SENTINEL }], futureFlag: true })),
  },
]

/** Changes that break what the reader depends on: it must fall back, not fail. */
const BROKEN: Drift[] = [
  ...METADATA_KEYS.map((key) => ({ name: `"${key}" removed`, line: without(key) })),
  ...METADATA_KEYS.flatMap((key) =>
    ([42, true, null, { nested: SENTINEL }, [SENTINEL]] as JsonValue[]).map((value) => ({ name: `"${key}" turned into ${JSON.stringify(value)}`, line: retyped(key, value) })),
  ),
  { name: 'every type renamed', line: mapRecord((r) => (typeof r.type === 'string' ? { ...r, type: `${r.type}-v2` } : r)) },
  { name: 'records wrapped in an envelope', line: (r) => JSON.stringify({ v: 2, record: r }) },
]

function drifted(text: string, line: (r: JsonRecord) => string): string {
  return text
    .split('\n')
    .map((l) => {
      try {
        const value: unknown = JSON.parse(l)
        return typeof value === 'object' && value !== null && !Array.isArray(value) ? line(value as JsonRecord) : l
      } catch {
        return l // malformed on purpose: left as it is
      }
    })
    .join('\n')
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  return (
    typeof s.id === 'string' && typeof s.folder === 'string' && s.folder !== '' && typeof s.title === 'string' && s.title !== '' &&
    typeof s.lastActiveMs === 'number' && (s.folderIsGuess === undefined || s.folderIsGuess === true) && (s.branch === undefined || (typeof s.branch === 'string' && s.branch !== ''))
  )
}

function wellFormed(r: SessionRead): boolean {
  return 'session' in r ? isSession(r.session) : ['sidechain', 'no conversation', 'unreadable'].includes(r.skip)
}

test('S-6: the samples hold every field the reader depends on, where the format puts it', () => {
  for (const [type, keys] of Object.entries(FORMAT)) {
    const lines = SCENARIOS.flatMap((s) => s.text.split('\n')).filter((l) => l.includes(`"type":"${type}"`))
    expect([type, lines.length > 0]).toEqual([type, true])
    for (const key of keys) expect([type, key, lines.some((l) => l.includes(`"${key}":`))]).toEqual([type, key, true])
  }
})

test('S-6: changes that keep the values keep the result', () => {
  for (const drift of SAME) {
    for (const s of SCENARIOS) {
      const r = summarize(drifted(s.text, drift.line).split('\n'), true, s.id, s.project, s.mtimeMs)
      expect([drift.name, s.name, r]).toEqual([drift.name, s.name, summarize(s.text.split('\n'), true, s.id, s.project, s.mtimeMs)])
    }
  }
})

test('S-6: changes that break the format fall back to well-formed sessions, never fail or leak', () => {
  for (const drift of BROKEN) {
    for (const s of SCENARIOS) {
      for (const isWhole of [true, false]) {
        const r = summarize(drifted(s.text, drift.line).split('\n'), isWhole, s.id, s.project, s.mtimeMs)
        expect([drift.name, s.name, wellFormed(r), JSON.stringify(r).includes(SENTINEL)]).toEqual([drift.name, s.name, true, false])
      }
    }
  }
})

test('S-6: a field of the wrong type counts as missing, exactly', () => {
  for (const key of METADATA_KEYS) {
    for (const value of [42, true, null, { nested: SENTINEL }, [SENTINEL]] as JsonValue[]) {
      if (key === 'isSidechain' && value === true) continue // a real value, not drift
      for (const s of SCENARIOS) {
        const asMissing = summarize(drifted(s.text, without(key)).split('\n'), true, s.id, s.project, s.mtimeMs)
        const r = summarize(drifted(s.text, retyped(key, value)).split('\n'), true, s.id, s.project, s.mtimeMs)
        expect([key, value, s.name, r]).toEqual([key, value, s.name, asMissing])
      }
    }
  }
})

test('S-6: a renamed title record falls back to the ID; a moved cwd to the project folder name', () => {
  const s = SCENARIOS.find((x) => x.expected?.title === 'Payments API')
  if (!s?.expected) throw new Error('no full scenario')
  const renamed = summarize(drifted(s.text, mapRecord((r) => (r.type === 'custom-title' || r.type === 'ai-title' ? { ...r, type: 'title-v2' } : r))).split('\n'), true, s.id, s.project, s.mtimeMs)
  expect(renamed).toEqual({ session: { ...s.expected, title: s.id.slice(0, 8), isUntitled: true } })
  const moved = summarize(drifted(s.text, mapRecord((r) => ('cwd' in r ? { ...r, cwd: { path: r.cwd ?? null } } : r))).split('\n'), true, s.id, s.project, s.mtimeMs)
  expect(moved).toEqual({ session: { ...s.expected, folder: s.project.replace(/-/g, '/'), folderIsGuess: true } })
})

test('S-6: a whole config folder in a drifted format still lists, end to end', async () => {
  for (const drift of [...SAME, ...BROKEN]) {
    const tree = new Map<string, FakeNode>()
    for (const s of SCENARIOS) tree.set(`${PROJECTS}/${s.project}/${s.id}.jsonl`, { kind: 'file', text: drifted(s.text, drift.line), mtimeMs: s.mtimeMs })
    const sessions = await readSessions(fakeEngine(tree).$, CONFIG_ROOT)
    expect([drift.name, sessions.every(isSession), JSON.stringify(sessions).includes(SENTINEL)]).toEqual([drift.name, true, false])
  }
})
