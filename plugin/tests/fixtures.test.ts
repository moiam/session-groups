// P3 task 1: the synthetic samples are what the reader's tests (and S-5, S-6)
// trust, so they are checked themselves: every case is present, the sentinel
// sits in every record the reader must not read, and the fake folder answers
// as the host's $.fs does.

import { expect, test } from 'claude-code/testing'

import { byteLength, listTree, readTree, statTree } from './fixtures/fake-fs'
import { fixtureTree, HEAD_BYTES, PROJECTS, SCENARIOS, SENTINEL, TAIL_BYTES } from './fixtures/sessions'

const TITLE_TYPES = new Set(['ai-title', 'custom-title'])
const MESSAGE_TYPES = new Set(['user', 'assistant', 'system', 'attachment'])

/** Every record type counted in local files (F-80), so the samples cover each. */
const KNOWN_TYPES = [
  'agent-color', 'agent-name', 'agent-setting', 'ai-title', 'api-request', 'api-request-blob', 'api-request-route',
  'api-request-shape', 'artifact-autoreact-ledger', 'artifact-comment-monitor', 'assistant', 'atis-latch', 'attachment',
  'continued-in', 'cost-state', 'custom-title', 'data-flow-incomplete', 'data-flow-records', 'derived-from',
  'file-history-delta', 'file-history-snapshot', 'frame-link', 'last-prompt', 'mode', 'permission-mode',
  'queue-operation', 'session-owner', 'system', 'tools-used', 'user',
]

function records(text: string): Array<{ line: string; type: unknown }> {
  const out: Array<{ line: string; type: unknown }> = []
  for (const line of text.split('\n')) {
    try {
      const value: unknown = JSON.parse(line)
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) out.push({ line, type: (value as { type?: unknown }).type })
    } catch {
      // malformed on purpose (R-SES-5)
    }
  }

  return out
}

test('every scenario says what the reader returns or why it skips the file, never both', () => {
  for (const s of SCENARIOS) {
    expect([s.name, s.expected === undefined, s.skip === undefined]).not.toEqual([s.name, true, true])
    expect([s.name, s.expected !== undefined && s.skip !== undefined]).toEqual([s.name, false])
    if (s.expected) expect(s.expected.id).toBe(s.id)
  }
  expect(new Set(SCENARIOS.map((s) => s.id)).size).toBe(SCENARIOS.length)
})

test('the samples cover every reader rule', () => {
  const covered = new Set(SCENARIOS.flatMap((s) => s.rules))
  for (const rule of ['R-SES-2', 'R-SES-3', 'R-SES-4', 'R-SES-5', 'R-PERF-3']) expect(covered.has(rule) ? rule : `missing ${rule}`).toBe(rule)
})

test('every known record type appears in the samples', () => {
  const seen = new Set(SCENARIOS.flatMap((s) => records(s.text).map((r) => r.type)))
  for (const type of KNOWN_TYPES) expect(seen.has(type) ? type : `missing ${type}`).toBe(type)
})

test('every message record, and every other record the reader must not read, holds the sentinel', () => {
  let messages = 0
  for (const s of SCENARIOS) {
    for (const r of records(s.text)) {
      if (typeof r.type === 'string' && TITLE_TYPES.has(r.type)) continue
      if (typeof r.type === 'string' && MESSAGE_TYPES.has(r.type)) messages += 1
      expect(r.line.includes(SENTINEL) ? 'has sentinel' : r.line).toBe('has sentinel')
    }
  }
  expect(messages).toBeGreaterThan(100)
})

test('title records never hold the sentinel, so a leak in a test is always a real leak', () => {
  for (const s of SCENARIOS) {
    for (const r of records(s.text)) {
      if (typeof r.type === 'string' && TITLE_TYPES.has(r.type)) expect(r.line.includes(SENTINEL)).toBe(false)
    }
  }
  for (const s of SCENARIOS) if (s.expected) expect(JSON.stringify(s.expected).includes(SENTINEL)).toBe(false)
})

test('the large samples are bigger than a head and a tail read together', () => {
  const large = SCENARIOS.filter((s) => s.rules.includes('R-PERF-3'))
  expect(large.length).toBe(2)
  for (const s of large) expect(byteLength(s.text)).toBeGreaterThan(2 * (HEAD_BYTES + TAIL_BYTES))
})

test('the fake folder lists, stats and reads like the host', () => {
  const tree = fixtureTree()
  const first = SCENARIOS[0]
  if (!first) throw new Error('no scenarios')
  const file = `${PROJECTS}/${first.project}/${first.id}.jsonl`

  const listed = listTree(tree, `${PROJECTS}/${first.project}`)
  expect('value' in listed).toBe(true)
  if ('value' in listed) {
    const names = listed.value.map((e) => `${e.name}:${e.kind}${e.isLink ? ':link' : ''}`)
    expect(names).toContain(`${first.id}.jsonl:file`)
    expect(names).toContain('folder-named.jsonl:dir')
    expect(names).toContain('link.jsonl:other:link')
    expect(names).toContain(`${first.id}:dir`)
  }

  const stat = statTree(tree, file)
  expect(stat).toEqual({ value: { kind: 'file', size: byteLength(first.text), mtimeMs: first.mtimeMs, isLink: false } })
  expect('deny' in statTree(tree, `${PROJECTS}/nothing.jsonl`)).toBe(true)
  expect('deny' in listTree(tree, `${PROJECTS}/nothing`)).toBe(true)

  // A byte range, past the end, and a cut through a multibyte character.
  const tree2 = new Map([['/f', { kind: 'file' as const, text: 'aé☕z', mtimeMs: 1 }]])
  expect(readTree(tree2, '/f', 0, 1)).toEqual({ value: 'a', bytes: 1 })
  expect(readTree(tree2, '/f', 1, 2)).toEqual({ value: 'é', bytes: 2 })
  expect(readTree(tree2, '/f', 2, 3)).toEqual({ value: '\uFFFD\uFFFD', bytes: 3 })
  expect(readTree(tree2, '/f', 99, 5)).toEqual({ value: '', bytes: 0 })
  expect('deny' in readTree(tree2, '/missing')).toBe(true)
})
