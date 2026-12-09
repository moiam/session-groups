// Store (P3 task 6): one test per R-GRP rule, named after it, and the store's
// part of R-CLR-1, R-RULE-8 and R-PNL-11. Changes are pure (config.ts); the
// reads and versioned writes (store.ts) run against a stand-in `$.store` that
// keeps the engine's rules (F-86).

import { expect, test } from 'claude-code/testing'

import { groupOf } from '../hooks/rules/match'
import {
  addGroup,
  addRule,
  assign,
  addGroupWith,
  recolorGroupById,
  renameGroupById,
  assignAll,
  assignById,
  deleteGroup,
  emptyConfig,
  MAX_NAME_LENGTH,
  moveGroup,
  PALETTE,
  parseConfig,
  recolorGroup,
  removeRule,
  renameGroup,
  setBack,
  unassign,
  type Change,
} from '../hooks/store/config'
import { loadConfig, STORE_KEY, updateConfig } from '../hooks/store/store'
import type { Session, StoredConfig } from '../types'
import { fakeStore } from './fixtures/fake-store'

/** The config a change gives; fails the test on an error. */
function ok(change: Change): StoredConfig {
  if ('error' in change) throw new Error(`unexpected ${change.error}`)

  return change.config
}

const errorOf = (change: Change) => ('error' in change ? change.error : 'ok')

function withGroups(...names: string[]): StoredConfig {
  return names.reduce((c, n) => ok(addGroup(c, n)), emptyConfig())
}

const session = (id: string, over: Partial<Session> = {}): Session => ({ id, project: '-p', folder: '/synthetic/work/api', branch: 'main', title: id, lastActiveMs: 1, ...over })

test('R-GRP-1: a group has a name of 1 to 40 characters, no tabs or newlines, unique ignoring case', () => {
  const c = withGroups('Backend')
  expect(errorOf(addGroup(c, ''))).toBe('name-empty')
  expect(errorOf(addGroup(c, '   '))).toBe('name-empty')
  expect(errorOf(addGroup(c, 'a\tb'))).toBe('name-bad-character')
  expect(errorOf(addGroup(c, 'a\nb'))).toBe('name-bad-character')
  expect(errorOf(addGroup(c, 'x'.repeat(MAX_NAME_LENGTH + 1)))).toBe('name-too-long')
  expect(errorOf(addGroup(c, '☕'.repeat(MAX_NAME_LENGTH)))).toBe('ok') // characters, not bytes
  expect(errorOf(addGroup(c, 'backend'))).toBe('name-taken')
  expect(errorOf(addGroup(c, ' BACKEND '))).toBe('name-taken')
  // Spaces around a name are dropped; inside it they are kept.
  expect(ok(addGroup(c, '  Mobile app ')).groups[1]?.name).toBe('Mobile app')
})

test('R-GRP-1: a group has a color from the palette and a position; a rename keeps its ID', () => {
  const c = ok(addGroup(withGroups('A'), 'B', 'red'))
  expect(c.groups.map((g) => [g.name, g.color])).toEqual([['A', 'default'], ['B', 'red']])
  const renamed = ok(renameGroup(c, 'b', 'Bravo'))
  expect(renamed.groups[1]).toEqual({ ...c.groups[1], name: 'Bravo' })
  expect(errorOf(renameGroup(c, 'A', 'b'))).toBe('name-taken')
  expect(errorOf(renameGroup(c, 'A', 'a'))).toBe('ok') // its own name, in another case
  expect(errorOf(renameGroup(c, 'Nope', 'X'))).toBe('no-such-group')
  expect(ok(recolorGroup(c, 'A', 'cyan')).groups[0]?.color).toBe('cyan')
})

test('R-GRP-2: position sets display order and rule priority; move goes one place up or down', () => {
  const c = withGroups('A', 'B', 'C')
  const moved = ok(moveGroup(c, 'C', 'up'))
  expect(moved.groups.map((g) => g.name)).toEqual(['A', 'C', 'B'])
  expect(ok(moveGroup(c, 'A', 'down')).groups.map((g) => g.name)).toEqual(['B', 'A', 'C'])
  expect(errorOf(moveGroup(c, 'A', 'up'))).toBe('already-first')
  expect(errorOf(moveGroup(c, 'C', 'down'))).toBe('already-last')
  // Priority follows: with the same rule in two groups, the higher one wins.
  const both = ok(addRule(ok(addRule(c, 'B', 'branch', 'main')), 'C', 'branch', 'main'))
  expect(groupOf(session('s'), both.groups, both.assignments, undefined)?.name).toBe('B')
  const swapped = ok(moveGroup(both, 'C', 'up'))
  expect(groupOf(session('s'), swapped.groups, swapped.assignments, undefined)?.name).toBe('C')
})

test('R-GRP-3: deleting a group deletes its rules and its manual assignments, nothing else', () => {
  let c = withGroups('Keep', 'Gone')
  c = ok(addRule(c, 'Gone', 'folder', '~/work/*'))
  c = ok(addRule(c, 'Keep', 'name', 'keep*'))
  c = ok(assign(c, 'chat-1', 'Gone'))
  c = ok(assign(c, 'chat-2', 'Keep'))
  c = ok(setBack(c, 'chat-1'))
  const after = ok(deleteGroup(c, 'gone'))
  expect(after.groups.map((g) => g.name)).toEqual(['Keep'])
  expect(after.groups[0]?.rules).toEqual([{ kind: 'name', pattern: 'keep*' }])
  expect(after.assignments).toEqual({ 'chat-2': c.groups[0]?.id ?? '' })
  expect(after.back).toEqual({ sessionId: 'chat-1' })
  expect(errorOf(deleteGroup(after, 'Gone'))).toBe('no-such-group')
})

test('R-GRP-3: sessions are never touched: the store writes one key of its own and nothing else', async () => {
  const fake = fakeStore()
  await updateConfig(fake.$, (c) => addGroup(c, 'A'))
  await updateConfig(fake.$, (c) => deleteGroup(c, 'A'))
  expect(fake.writes.map((w) => w.key)).toEqual([STORE_KEY, STORE_KEY])
  expect(Object.keys(fake.$)).toEqual(['store']) // no $.fs: the stand-in would have failed on any file call
})

test('R-GRP-4: a new group is placed last, with an ID never used before', () => {
  let c = withGroups('A', 'B')
  expect(c.groups.map((g) => g.id)).toEqual(['g1', 'g2'])
  c = ok(deleteGroup(c, 'B'))
  c = ok(addGroup(c, 'C'))
  expect(c.groups.map((g) => [g.name, g.id])).toEqual([['A', 'g1'], ['C', 'g3']])
})

test('R-CLR-1: a new group is the soft `default` unless a color is given; `default` is offered first (D-38)', () => {
  expect(PALETTE).toEqual(['default', 'blue', 'orange', 'green', 'pink', 'cyan', 'yellow', 'purple', 'red'])
  const c = ok(addGroup(withGroups('A', 'B'), 'C', 'cyan'))
  expect(c.groups.map((g) => g.color)).toEqual(['default', 'default', 'cyan'])
  expect(ok(recolorGroup(c, 'A', 'red')).groups[0]?.color).toBe('red')
  expect(ok(recolorGroup(c, 'C', 'default')).groups[2]?.color).toBe('default')
  expect(parseConfig({ version: 1, groups: [{ id: 'g1', name: 'A', color: 'default', rules: [] }] }).config.groups[0]?.color).toBe('default')
})

test('R-RULE-8: manual assignments are stored by session ID; unassign removes one', () => {
  let c = withGroups('A', 'B')
  c = ok(assign(c, 'chat-1', 'a'))
  c = ok(assign(c, 'chat-1', 'B')) // a second add moves it
  expect(c.assignments).toEqual({ 'chat-1': 'g2' })
  expect(errorOf(assign(c, 'chat-2', 'Nope'))).toBe('no-such-group')
  expect(ok(unassign(c, 'chat-1')).assignments).toEqual({})
  expect(ok(unassign(c, 'never-assigned')).assignments).toEqual(c.assignments)
  // From the list's picker, by group ID, whatever the group is called now.
  expect(ok(assignById(c, 'chat-3', 'g1')).assignments).toEqual({ 'chat-1': 'g2', 'chat-3': 'g1' })
  expect(errorOf(assignById(c, 'chat-3', 'g9'))).toBe('no-such-group')
})

test('D-45: a group is renamed or recolored by ID, whatever it is called now', () => {
  const c = withGroups('A', 'B')
  expect(ok(renameGroupById(c, 'g2', ' Clientes ')).groups.map((g) => g.name)).toEqual(['A', 'Clientes'])
  expect(errorOf(renameGroupById(c, 'g2', 'a'))).toBe('name-taken')
  expect(ok(renameGroupById(c, 'g2', 'b')).groups.map((g) => g.name)).toEqual(['A', 'b'])
  expect(ok(recolorGroupById(c, 'g1', 'green')).groups.map((g) => g.color)).toEqual(['green', 'default'])
  expect(errorOf(recolorGroupById(c, 'g9', 'red'))).toBe('no-such-group')
})

test('R-PNL-12, D-42: several chats move in one change, or none; a new group can be made with them in it', () => {
  const c = withGroups('A', 'B')
  const moved = ok(assignAll(c, ['x', 'y', 'z'], 'g2'))
  expect(moved.assignments).toEqual({ x: 'g2', y: 'g2', z: 'g2' })
  expect(ok(assignAll(moved, ['x', 'y', 'never'], undefined)).assignments).toEqual({ z: 'g2' })
  expect(errorOf(assignAll(c, ['x'], 'g9'))).toBe('no-such-group')
  const made = ok(addGroupWith(c, '  Clientes ', ['x', 'y']))
  expect(made.groups.map((g) => [g.id, g.name, g.color])).toEqual([['g1', 'A', 'default'], ['g2', 'B', 'default'], ['g3', 'Clientes', 'default']])
  expect(made.assignments).toEqual({ x: 'g3', y: 'g3' })
  expect(errorOf(addGroupWith(c, 'a', ['x']))).toBe('name-taken')
  expect(errorOf(addGroupWith(c, '   ', ['x']))).toBe('name-empty')
})

test('rules are kept in their order and removed by index', () => {
  let c = withGroups('A')
  c = ok(addRule(c, 'A', 'folder', ' ~/work/* '))
  c = ok(addRule(c, 'A', 'branch', 'main'))
  expect(c.groups[0]?.rules).toEqual([{ kind: 'folder', pattern: '~/work/*' }, { kind: 'branch', pattern: 'main' }])
  expect(ok(removeRule(c, 'A', 0)).groups[0]?.rules).toEqual([{ kind: 'branch', pattern: 'main' }])
  for (const bad of [-1, 2, 0.5]) expect(errorOf(removeRule(c, 'A', bad))).toBe('no-such-rule')
  expect(errorOf(addRule(c, 'A', 'name', ' '))).toBe('pattern-empty')
  expect(errorOf(addRule(c, 'A', 'name', 'a\nb'))).toBe('pattern-bad-character')
  expect(errorOf(addRule(c, 'A', 'name', 'x'.repeat(201)))).toBe('pattern-too-long')
  expect(errorOf(addRule(c, 'Nope', 'name', 'x'))).toBe('no-such-group')
})

test('R-PNL-11: the store keeps the chat to go back to', () => {
  expect(ok(setBack(emptyConfig(), 'chat-9')).back).toEqual({ sessionId: 'chat-9' })
})

test('a stored value is checked: damaged entries are left out one by one, never the whole', () => {
  const stored = {
    version: 1,
    nextId: 'x',
    groups: [
      { id: 'g1', name: 'Good', color: 'blue', rules: [{ kind: 'folder', pattern: '~/a' }, { kind: 'regex', pattern: '.*' }, { kind: 'name' }] },
      { id: 'g2', name: 'Bad color', color: 'magenta', rules: [] },
      { id: 'g1', name: 'Same ID', color: 'red', rules: [] },
      { id: 'g7', name: 'good', color: 'red', rules: [] }, // same name ignoring case
      { id: 'g8', name: 'Tab\there', color: 'red', rules: [] },
      'not a group',
      { id: 'g9', name: 'Fine', color: 'green', rules: [] },
    ],
    assignments: { 'chat-1': 'g1', 'chat-2': 'g2', 'chat-3': 9 },
    back: { sessionId: 42 },
    future: 'ignored',
  }
  const { config, dropped, isNewer } = parseConfig(stored)
  expect(isNewer).toBe(false)
  expect(config.groups.map((g) => [g.id, g.name, g.rules.length])).toEqual([['g1', 'Good', 1], ['g9', 'Fine', 0]])
  expect(config.assignments).toEqual({ 'chat-1': 'g1' })
  expect(config.back).toBeUndefined()
  expect(config.nextId).toBe(10) // above every ID in use
  expect(dropped).toBe(2 + 5 + 2 + 1)
  for (const raw of [undefined, null, 42, 'text', [], {}]) expect(parseConfig(raw).config).toEqual(emptyConfig())
})

test('a store written by a newer plugin is read as empty and never overwritten', async () => {
  const newer = { version: 2, groups: 'a new shape' }
  expect(parseConfig(newer).isNewer).toBe(true)
  const fake = fakeStore({ [STORE_KEY]: newer })
  expect(await updateConfig(fake.$, (c) => addGroup(c, 'A'))).toEqual({ error: 'newer-store' })
  expect(fake.data.get(STORE_KEY)).toEqual(newer)
})

test('a change round-trips through $.store', async () => {
  const fake = fakeStore()
  expect((await loadConfig(fake.$)).config).toEqual(emptyConfig())
  const written = await updateConfig(fake.$, (c) => addGroup(c, 'A', 'pink'))
  const loaded = await loadConfig(fake.$)
  expect('config' in written ? written.config : written).toEqual(loaded.config)
  expect(loaded.config.groups.map((g) => [g.name, g.color])).toEqual([['A', 'pink']])
  expect(await updateConfig(fake.$, (c) => addGroup(c, 'a'))).toEqual({ error: 'name-taken' })
  expect(fake.writes.length).toBe(1)
})

test('two sessions changing the store at once both keep their change', async () => {
  const fake = fakeStore()
  await updateConfig(fake.$, (c) => addGroup(c, 'Mine'))
  // Another session adds a group between our read and our write, once.
  let other = true
  fake.beforeSet = () => {
    if (!other) return
    other = false
    const now = parseConfig(fake.data.get(STORE_KEY)).config
    void fake.$.store.set(STORE_KEY, ok(addGroup(now, 'Theirs'))) // lands at once: the stand-in's set never waits
  }
  const r = await updateConfig(fake.$, (c) => addGroup(c, 'Second'))
  expect('config' in r).toBe(true)
  expect((await loadConfig(fake.$)).config.groups.map((g) => g.name)).toEqual(['Mine', 'Theirs', 'Second'])
})

test('a store that stays locked or contended gives up with "busy", writing nothing', async () => {
  const locked = fakeStore()
  locked.failSets = 99
  expect(await updateConfig(locked.$, (c) => addGroup(c, 'A'))).toEqual({ error: 'busy' })
  expect(locked.writes).toEqual([])
  // A versioned read that meets the lock is tried again, not given up on (review).
  const readLocked = fakeStore()
  readLocked.failVersionedGets = 2
  expect('config' in (await updateConfig(readLocked.$, (c) => addGroup(c, 'A')))).toBe(true)
  readLocked.failVersionedGets = 99
  expect(await updateConfig(readLocked.$, (c) => addGroup(c, 'B'))).toEqual({ error: 'busy' })
  // A lock that frees up after a try is fine.
  const once = fakeStore()
  once.failSets = 1
  expect('config' in (await updateConfig(once.$, (c) => addGroup(c, 'A')))).toBe(true)
})

test('R-RULE-9: a group never holds the same rule twice (D-39)', () => {
  let c = emptyConfig()
  const add = (kind: 'folder' | 'branch' | 'name', pattern: string) => {
    const r = addRule(c, 'A', kind, pattern)
    if ('config' in r) c = r.config

    return 'error' in r ? r.error : 'added'
  }
  const g = addGroup(c, 'A')
  if (!('config' in g)) throw new Error('no group')
  c = g.config
  expect(add('name', '*Kotar*')).toBe('added')
  expect(add('name', '*kotar*')).toBe('rule-exists') // names ignore case
  expect(add('name', '  *Kotar*  ')).toBe('rule-exists')
  expect(add('folder', '~/work/api')).toBe('added')
  expect(add('folder', '~/work/api/')).toBe('rule-exists') // a trailing / changes nothing
  expect(add('folder', '~/Work/api')).toBe('added') // folders match case-sensitively
  expect(add('branch', 'main')).toBe('added')
  expect(add('branch', 'Main')).toBe('added')
  expect(add('branch', '*Kotar*')).toBe('added') // same text, another kind
  expect(c.groups[0]?.rules.length).toBe(6)
})

test('a change that would take the store past its 4 MiB is refused as full, not retried as busy (S-9 review)', async () => {
  const fake = fakeStore()
  const assignments: Record<string, string> = {}
  for (let i = 0; i < 100_000; i += 1) assignments[`synthetic-session-${String(i).padStart(24, '0')}`] = 'g1'
  const result = await updateConfig(fake.$, (c) => ({ config: { ...c, assignments } }))
  // Compared as one word: a failing diff of the 4 MiB config would not fit the test report.
  expect('error' in result ? result.error : 'written').toBe('store-full')
  expect(fake.writes.length).toBe(0)
  // A change that fits is written as before.
  expect('config' in (await updateConfig(fake.$, (c) => addGroup(c, 'A')))).toBe(true)
})
