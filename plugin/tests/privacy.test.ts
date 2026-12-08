// Sensor S-5, runtime part (HARNESS.md §2): reading samples full of sentinel
// text never puts that text in anything the plugin returns, stores or logs.
// The static part is scripts/check-privacy.sh. scripts/sensors.sh requires the
// tests named "S-5: …" to have run and passed.
//
// Checks what the reader returns, what the store keeps about sessions, and
// the text every /groups command shows.

import type { FsEntry } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { readSessionFile, readSessions, summarize, HEAD_BYTES, TAIL_BYTES } from '../hooks/sessions/read'
import { fakeEngine, listTree, type FakeNode } from './fixtures/fake-fs'
import { fakeStore } from './fixtures/fake-store'
import { addGroup, addRule, assign, setBack } from '../hooks/store/config'
import { STORE_KEY, updateConfig } from '../hooks/store/store'
import { assistantToolUse, attachment, jsonl, userText, userToolResult } from './fixtures/records'
import { band, bandLines } from './fixtures/band'
import { startPlugin } from './fixtures/plugin'
import { CONFIG_ROOT, fixtureTree, PROJECTS, SCENARIOS, SENTINEL } from './fixtures/sessions'

const leaks = (value: unknown) => JSON.stringify(value).includes(SENTINEL)

test('S-5: the sessions read from every sample hold no sentinel', async () => {
  const { $ } = fakeEngine(fixtureTree())
  const sessions = await readSessions($, CONFIG_ROOT)
  expect(sessions.length).toBeGreaterThan(0)
  expect(leaks(sessions)).toBe(false)
})

test('S-5: every file under projects/, noise included, read one by one, holds no sentinel', async () => {
  const tree = fixtureTree()
  const { $ } = fakeEngine(tree)
  for (const folder of ['', ...new Set(SCENARIOS.map((s) => s.project))]) {
    const dir = folder === '' ? PROJECTS : `${PROJECTS}/${folder}`
    const listed = listTree(tree, dir)
    if (!('value' in listed)) continue
    for (const entry of listed.value) {
      const r = await readSessionFile($, PROJECTS, folder, entry)
      expect([entry.name, leaks(r)]).toEqual([entry.name, false])
    }
  }
})

test('S-5: read whole or in part, no sample gives the sentinel back', () => {
  for (const s of SCENARIOS) {
    for (const isWhole of [true, false]) expect(leaks(summarize(s.text.split('\n'), isWhole, s.id, s.project, s.mtimeMs))).toBe(false)
  }
})

test('S-5: wherever a range cuts a line, no nested content is read as a record', async () => {
  // Lines whose nested values look like records with a cwd, a title and a
  // branch (userToolResult). The tail range is made to start exactly on each
  // nested "{" in turn: the reader must drop that piece, never read it as a
  // record of its own. (Padding at the end moves where the tail starts; ASCII
  // only, so characters are bytes.)
  //
  // Two layers stop it: read.ts drops the tail's first, cut line, and the
  // scanner refuses a line with anything after its closing brace. Deliberate
  // break (2026-12-07): this test fails only with both removed; without the
  // second alone, R-SES-5 fails; without the first alone, nothing does.
  const where = { sessionId: 'cut', cwd: '/synthetic/work/cut', gitBranch: 'cut' }
  const triple = jsonl([userToolResult(where), attachment(where), assistantToolUse(where)])
  const body = jsonl([userText(where)]) + triple.repeat(Math.ceil((1.5 * (HEAD_BYTES + TAIL_BYTES)) / triple.length))
  const tailStart = body.length - TAIL_BYTES - 1 // the reader starts its tail one byte early
  const path = `${PROJECTS}/-cut/cut.jsonl`

  let cuts = 0
  for (let at = tailStart + 64; at < tailStart + 64 + triple.length; at += 1) {
    if (body[at] !== '{' || body[at - 1] === '\n') continue // only nested objects
    const pad = at - tailStart // bytes to add at the end so the tail starts at `at`
    const text = `${body}{"type":"pad","p":"${'p'.repeat(pad - 22)}"}\n`
    expect(text.length - TAIL_BYTES - 1).toBe(at)
    const tree = new Map<string, FakeNode>([[path, { kind: 'file', text, mtimeMs: 1 }]])
    const listed = listTree(tree, `${PROJECTS}/-cut`)
    const entry: FsEntry | undefined = 'value' in listed ? listed.value[0] : undefined
    if (!entry) throw new Error('no entry')
    const r = await readSessionFile(fakeEngine(tree).$, PROJECTS, '-cut', entry)
    expect([at, r]).toEqual([at, { session: { id: 'cut', project: '-cut', folder: where.cwd, branch: 'cut', title: 'cut', isUntitled: true, lastActiveMs: 1 } }])
    cuts += 1
  }
  expect(cuts).toBeGreaterThan(5)
})

test('S-5: what the store keeps about every sample session holds no sentinel', async () => {
  const sessions = await readSessions(fakeEngine(fixtureTree()).$, CONFIG_ROOT)
  const store = fakeStore()
  await updateConfig(store.$, (c) => addGroup(c, 'Everything'))
  for (const s of sessions) {
    // Rules made from what was read, as a person would type them.
    await updateConfig(store.$, (c) => addRule(c, 'Everything', 'name', s.title))
    await updateConfig(store.$, (c) => addRule(c, 'Everything', 'folder', s.folder))
    if (s.branch) await updateConfig(store.$, (c) => addRule(c, 'Everything', 'branch', s.branch ?? ''))
    await updateConfig(store.$, (c) => assign(c, s.id, 'Everything'))
    await updateConfig(store.$, (c) => setBack(c, s.id))
  }
  expect(store.writes.length).toBeGreaterThan(sessions.length * 3)
  expect(leaks(store.data.get(STORE_KEY))).toBe(false)
})

test('S-5: the text of every /groups command, run over every sample, holds no sentinel', async ($, on) => {
  const first = SCENARIOS[0]
  if (!first) throw new Error('no scenarios')
  const p = await startPlugin($, on, { tree: fixtureTree(), sessionId: first.id, answer: () => 'Cancel' })
  const texts: string[] = []
  for (const args of [
    '', 'new All', 'rule All folder *', 'rule All name *', 'new Branches green', 'rule Branches branch *', 'add All', '',
    'rules', 'rules All', 'unrule All 1', 'color All red', 'rename All Everything', 'move Branches up', 'back', 'unassign',
    'delete Everything', 'nope', '',
  ]) {
    texts.push(await p.run(args))
  }
  expect(texts.filter((t) => t.includes(SENTINEL))).toEqual([])
})

test('S-5: what the list draws over every sample holds no sentinel', async ($, on) => {
  const first = SCENARIOS[0]
  if (!first) throw new Error('no scenarios')
  const p = await startPlugin($, on, { tree: fixtureTree(), sessionId: first.id })
  // One group holds every chat, and it opens with the list: every row is drawn.
  await p.run('new All')
  await p.run('rule All name *')
  await p.run('')
  const ui = await $.ui.mount(band(200))
  const shown = bandLines(await ui.drawn(), true).join('\n')
  await ui.unmount()
  const titles = SCENARIOS.flatMap((s) => (s.expected ? [s.expected.isUntitled ? 'Untitled' : s.expected.title] : []))
  expect(titles.filter((t) => !shown.includes(t))).toEqual([])
  expect(shown.includes(SENTINEL)).toBe(false)
})
