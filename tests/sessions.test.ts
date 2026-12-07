// Session reader (P3 task 2): one test per R-SES rule, named after it, plus
// R-PERF-3. Runs the reader on the synthetic samples through a stand-in `$`.

import { expect, test } from 'claude-code/testing'

import { claudeConfigDir, decodeProjectFolder, HEAD_BYTES, readSessionFile, readSessions, summarize, TAIL_BYTES } from '../hooks/sessions/read'
import { METADATA_KEYS, pickTopLevel } from '../hooks/sessions/scan'
import { fakeEngine } from './fixtures/fake-fs'
import { CONFIG_ROOT, fixtureTree, HEAD_BYTES as FIXTURE_HEAD, NOTES, PROJECTS, SCENARIOS, SENTINEL, TAIL_BYTES as FIXTURE_TAIL } from './fixtures/sessions'

const expectedSessions = SCENARIOS.flatMap((s) => (s.expected ? [s.expected] : [])).sort((a, b) => b.lastActiveMs - a.lastActiveMs)

test('the samples use the reader\'s own head and tail sizes', () => {
  expect([FIXTURE_HEAD, FIXTURE_TAIL]).toEqual([HEAD_BYTES, TAIL_BYTES])
})

test('R-SES-1: the config folder is $CLAUDE_CONFIG_DIR, else ~/.claude', async () => {
  const at = async (env: Record<string, string>) => claudeConfigDir(fakeEngine(new Map(), env).$)
  expect(await at({ CLAUDE_CONFIG_DIR: '/synthetic/custom/', HOME: '/synthetic/me' })).toBe('/synthetic/custom')
  expect(await at({ CLAUDE_CONFIG_DIR: '~/alt', HOME: '/synthetic/me' })).toBe('/synthetic/me/alt')
  expect(await at({ CLAUDE_CONFIG_DIR: '', HOME: '/synthetic/me/' })).toBe('/synthetic/me/.claude')
  expect(await at({ HOME: '/synthetic/me' })).toBe('/synthetic/me/.claude')
  expect(await at({})).toBeUndefined()
})

test('R-SES-1: reads projects/*/*.jsonl only, across every project folder', async () => {
  const { $, log } = fakeEngine(fixtureTree())
  const sessions = await readSessions($, CONFIG_ROOT)

  expect(sessions.map((s) => s.id)).toEqual(expectedSessions.map((s) => s.id))
  // Subagent folders, stray files, links and folders named .jsonl are never read.
  for (const read of log.reads) expect(read.path).toMatch(/^\/synthetic\/claude-config\/projects\/[^/]+\/[^/]+\.jsonl$/)
  expect(log.reads.some((r) => r.path.includes('/subagents/'))).toBe(false)
  expect(log.lists.some((p) => p.includes('/subagents'))).toBe(false)
})

test('R-SES-1: no projects folder gives no sessions, not an error', async () => {
  const { $ } = fakeEngine(new Map())
  expect(await readSessions($, '/synthetic/nowhere')).toEqual([])
})

test('R-SES-2: every field comes from its source, or its fallback, newest first', async () => {
  const { $ } = fakeEngine(fixtureTree())
  expect(await readSessions($, CONFIG_ROOT)).toEqual(expectedSessions)
})

test('R-SES-2: each scenario on its own', () => {
  for (const s of SCENARIOS) {
    const r = summarize(s.text.split('\n'), true, s.id, s.project, s.mtimeMs)
    if (s.rules.includes('R-PERF-3')) continue // read in part; checked under R-PERF-3
    expect([s.name, r]).toEqual([s.name, s.expected ? { session: s.expected } : { skip: s.skip }])
  }
})

test('R-SES-2: the folder fallback decodes the project folder name, lossily', () => {
  expect(decodeProjectFolder(NOTES.dir)).toBe(NOTES.decoded)
})

test('R-SES-3: only six metadata keys are ever decoded, and never from nested values', () => {
  for (const s of SCENARIOS) {
    for (const line of s.text.split('\n')) {
      const picked = pickTopLevel(line)
      if (picked === undefined) continue
      for (const [key, value] of Object.entries(picked)) {
        expect((METADATA_KEYS as readonly string[]).includes(key)).toBe(true)
        expect(String(value).includes(SENTINEL)).toBe(false)
      }
    }
  }
})

test('R-SES-3: what the reader returns holds no content', async () => {
  const { $ } = fakeEngine(fixtureTree())
  expect(JSON.stringify(await readSessions($, CONFIG_ROOT)).includes(SENTINEL)).toBe(false)
})

test('R-SES-4: background agent sessions and sessions with no conversation are skipped', async () => {
  const { $ } = fakeEngine(fixtureTree())
  const listed = new Set((await readSessions($, CONFIG_ROOT)).map((s) => s.id))
  const skipped = SCENARIOS.filter((s) => s.skip !== undefined)
  expect(skipped.map((s) => s.skip).sort()).toEqual(['no conversation', 'no conversation', 'sidechain'])
  for (const s of skipped) expect(listed.has(s.id)).toBe(false)
})

test('R-SES-5: unknown record types and malformed lines are skipped, never fatal', () => {
  for (const name of ['unknown record types', 'malformed lines']) {
    const s = SCENARIOS.find((x) => x.name.startsWith(name))
    if (!s?.expected) throw new Error(`no scenario "${name}"`)
    expect(summarize(s.text.split('\n'), true, s.id, s.project, s.mtimeMs)).toEqual({ session: s.expected })
  }
  for (const line of ['', '   ', '[1]', '"x"', '42', 'null', '{', '{"a":', '{"type":"user"', '{"type":"user"}x', '{"type":tru}', '\u0000']) {
    expect(pickTopLevel(line)).toBeUndefined()
  }
})

test('R-SES-5: a file that fails to read is skipped and the rest still listed', async () => {
  const first = expectedSessions[0]
  const scenario = SCENARIOS.find((s) => s.id === first?.id)
  if (!scenario) throw new Error('no scenario')
  const path = `${PROJECTS}/${scenario.project}/${scenario.id}.jsonl`
  const { $ } = fakeEngine(fixtureTree(), {}, new Set([path]))
  const sessions = await readSessions($, CONFIG_ROOT)
  expect(sessions.map((s) => s.id)).toEqual(expectedSessions.slice(1).map((s) => s.id))
  expect(await readSessionFile($, PROJECTS, scenario.project, { name: `${scenario.id}.jsonl`, kind: 'file', size: 10, mtimeMs: 1, isLink: false })).toEqual({ skip: 'unreadable' })
})

test('R-PERF-3: large files are read in two ranges, a head and a tail, never whole', async () => {
  const { $, log } = fakeEngine(fixtureTree())
  await readSessions($, CONFIG_ROOT)
  for (const s of SCENARIOS.filter((x) => x.rules.includes('R-PERF-3'))) {
    const reads = log.reads.filter((r) => r.path.endsWith(`/${s.id}.jsonl`))
    expect(reads.map((r) => [r.offset === 0 ? 'head' : 'tail', r.length])).toEqual([['head', HEAD_BYTES], ['tail', TAIL_BYTES]])
    expect(reads.reduce((sum, r) => sum + r.bytes, 0)).toBe(HEAD_BYTES + TAIL_BYTES)
  }
  // Every read, small files included, asks for a bounded range.
  for (const r of log.reads) expect(typeof r.length).toBe('number')
})

test('the scanner reads escaped strings, spacing and repeated keys as JSON.parse does', () => {
  expect(pickTopLevel(' { "type" : "custom-title" , "customTitle" : "a \\"quoted\\" \\\\ title" } ')).toEqual({ type: 'custom-title', customTitle: 'a "quoted" \\ title' })
  expect(pickTopLevel('{"type":"ai-title","aiTitle":"one","aiTitle":"two"}')).toEqual({ type: 'ai-title', aiTitle: 'two' })
  expect(pickTopLevel('{"message":{"type":"x","cwd":"/n"},"type":"user","cwd":"/top","isSidechain":false}')).toEqual({ type: 'user', cwd: '/top', isSidechain: false })
  expect(pickTopLevel('{"cwd":{"nested":true},"type":"user"}')).toEqual({ type: 'user' })
  expect(pickTopLevel('{"text":"brace } and quote \\" inside","type":"user"}')).toEqual({ type: 'user' })
  expect(pickTopLevel('{}')).toEqual({})
})
