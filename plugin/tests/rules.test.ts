// Rules engine (P3 task 5): one test per R-RULE rule, named after it.
// Plain values only: the engine takes no `$` (SPEC §5).

import { expect, test } from 'claude-code/testing'

import { bucketSessions, expandFolderPattern, globMatch, groupOf, ruleMatches } from '../hooks/rules/match'
import type { Assignments, Group, Rule, Session } from '../types'

const HOME = '/synthetic/home'

function session(id: string, over: Partial<Session> = {}): Session {
  return { id, project: '-p', folder: `${HOME}/work/api`, branch: 'main', title: `Chat ${id}`, lastActiveMs: 1, ...over }
}

function group(id: string, rules: Rule[], over: Partial<Group> = {}): Group {
  return { id, name: id, color: 'blue', rules, ...over }
}

const folder = (pattern: string): Rule => ({ kind: 'folder', pattern })
const branch = (pattern: string): Rule => ({ kind: 'branch', pattern })
const name = (pattern: string): Rule => ({ kind: 'name', pattern })
const none: Assignments = {}

const groupId = (s: Session, groups: Group[], assignments: Assignments = none) => groupOf(s, groups, assignments, HOME)?.id

test('R-RULE-1: a rule looks at the folder, the branch or the title', () => {
  const s = session('a', { folder: '/synthetic/x', branch: 'feature/login', title: 'Fix login' })
  expect(ruleMatches(folder('/synthetic/x'), s, HOME)).toBe(true)
  expect(ruleMatches(branch('feature/login'), s, HOME)).toBe(true)
  expect(ruleMatches(name('Fix login'), s, HOME)).toBe(true)
  // Each kind looks only at its own field.
  expect(ruleMatches(folder('feature/login'), s, HOME)).toBe(false)
  expect(ruleMatches(branch('Fix login'), s, HOME)).toBe(false)
  expect(ruleMatches(name('/synthetic/x'), s, HOME)).toBe(false)
})

test('R-RULE-2: * takes any run of characters, / included; ? one character; the rest is literal', () => {
  expect(globMatch('*', '')).toBe(true)
  expect(globMatch('feature/*', 'feature/login')).toBe(true)
  expect(globMatch('feature/*', 'feature/a/b')).toBe(true)
  expect(globMatch('feature/*', 'feature')).toBe(false)
  expect(globMatch('*login*', 'fix-login-redirect')).toBe(true)
  expect(globMatch('v?', 'v2')).toBe(true)
  expect(globMatch('v?', 'v')).toBe(false)
  expect(globMatch('v?', 'v22')).toBe(false)
  expect(globMatch('?', '☕')).toBe(true)
  expect(globMatch('a*b*c', 'aXXbYYbZZc')).toBe(true)
  expect(globMatch('a*b*c', 'aXXbYYbZZ')).toBe(false)
  // Regex characters mean themselves.
  expect(globMatch('v1.2 (old)[x]+$', 'v1.2 (old)[x]+$')).toBe(true)
  expect(globMatch('v1.2', 'v1x2')).toBe(false)
  // No pattern is slow: a classic catastrophic case answers at once.
  const started = Date.now()
  expect(globMatch(`${'*a'.repeat(30)}b`, 'a'.repeat(5000))).toBe(false)
  expect(Date.now() - started).toBeLessThan(500)
})

test('R-RULE-2: a pattern without * matches the whole value, not a part (owner, 2026-12-08)', () => {
  const s = session('a', { folder: `${HOME}/work/acme/api` })
  expect(ruleMatches(folder('~/work/acme'), s, HOME)).toBe(false)
  expect(ruleMatches(folder('~/work/acme*'), s, HOME)).toBe(true)
  expect(ruleMatches(folder('~/work/*'), s, HOME)).toBe(true)
  expect(ruleMatches(folder('~/work/acme/api'), s, HOME)).toBe(true)
})

test('R-RULE-2: a leading ~ in a folder pattern is the home folder', () => {
  expect(expandFolderPattern('~', HOME)).toBe(HOME)
  expect(expandFolderPattern('~/work/*', HOME)).toBe(`${HOME}/work/*`)
  expect(expandFolderPattern('~/work/', `${HOME}/`)).toBe(`${HOME}/work`)
  expect(expandFolderPattern('/srv/x//', HOME)).toBe('/srv/x')
  expect(expandFolderPattern('/', HOME)).toBe('/')
  expect(expandFolderPattern('~other/x', HOME)).toBe('~other/x')
  expect(expandFolderPattern('a/~/b', HOME)).toBe('a/~/b')
  // No home known: the ~ stays and matches no real folder.
  expect(ruleMatches(folder('~/work/*'), session('a'), undefined)).toBe(false)
  expect(ruleMatches(folder('~/work/*'), session('a'), HOME)).toBe(true)
})

test('R-RULE-2: folder and branch match case-sensitively, name ignoring case', () => {
  const s = session('a', { folder: '/synthetic/Work', branch: 'Feature/X', title: 'Fix LOGIN Redirect' })
  expect(ruleMatches(folder('/synthetic/work'), s, HOME)).toBe(false)
  expect(ruleMatches(folder('/synthetic/Work'), s, HOME)).toBe(true)
  expect(ruleMatches(branch('feature/*'), s, HOME)).toBe(false)
  expect(ruleMatches(branch('Feature/*'), s, HOME)).toBe(true)
  expect(ruleMatches(name('*login*'), s, HOME)).toBe(true)
  expect(ruleMatches(name('FIX *'), s, HOME)).toBe(true)
  expect(ruleMatches(name('Café*'), session('b', { title: 'CAFÉ notes' }), HOME)).toBe(true)
})

test('R-RULE-3: the first match wins: groups in position order, then rules in their order', () => {
  const s = session('a', { folder: `${HOME}/work/api`, branch: 'main', title: 'Payments' })
  const first = group('first', [name('nothing'), branch('main')])
  const second = group('second', [folder('~/work/*')])
  expect(groupId(s, [first, second])).toBe('first')
  expect(groupId(s, [second, first])).toBe('second')
  // Within a group, a later rule matches when the earlier ones don't.
  expect(groupId(s, [group('g', [folder('/nowhere'), name('pay*')])])).toBe('g')
})

test('R-RULE-3: a manual assignment comes before every rule', () => {
  const s = session('a')
  const byRule = group('byRule', [folder('~/*')])
  const byHand = group('byHand', [])
  expect(groupId(s, [byRule, byHand], { a: 'byHand' })).toBe('byHand')
})

test('R-RULE-4: a session with no assignment and no matching rule is Ungrouped, always last', () => {
  const groups = [group('g1', [branch('main')]), group('g2', [name('*x*')])]
  const sessions = [session('lost', { branch: 'dev', title: 'none' }), session('m'), session('x', { branch: 'dev', title: 'x' })]
  expect(groupId(session('lost', { branch: 'dev', title: 'none' }), groups)).toBeUndefined()
  const buckets = bucketSessions(sessions, groups, none, HOME)
  expect(buckets.map((b) => [b.group?.id ?? 'Ungrouped', b.sessions.map((s) => s.id)])).toEqual([
    ['g1', ['m']],
    ['g2', ['x']],
    ['Ungrouped', ['lost']],
  ])
  // Empty groups still show; Ungrouped only when it holds something.
  expect(bucketSessions([session('m')], groups, none, HOME).map((b) => b.group?.id ?? 'Ungrouped')).toEqual(['g1', 'g2'])
  expect(bucketSessions([], [], none, HOME)).toEqual([])
})

test('R-RULE-5: membership is computed each time, so a new rule applies to past sessions too', () => {
  const old = session('old', { lastActiveMs: 0, branch: 'legacy' })
  const before = [group('g', [branch('main')])]
  const after = [group('g', [branch('main'), branch('legacy')])]
  expect(groupId(old, before)).toBeUndefined()
  expect(groupId(old, after)).toBe('g')
  // Nothing is kept between calls: inputs are left as they were.
  const groups = [group('g', [branch('*')])]
  const frozen = JSON.stringify(groups)
  bucketSessions([old], groups, none, HOME)
  expect(JSON.stringify(groups)).toBe(frozen)
})

test('R-RULE-6: with no folder or branch data, only name rules or a manual assignment can match', () => {
  const guessed = session('g', { folder: `${HOME}/work/notes/v2`, folderIsGuess: true, branch: undefined, title: 'Notes' })
  expect(ruleMatches(folder('*'), guessed, HOME)).toBe(false)
  expect(ruleMatches(branch('*'), guessed, HOME)).toBe(false)
  expect(ruleMatches(name('notes'), guessed, HOME)).toBe(true)
  expect(groupId(guessed, [group('f', [folder('*'), branch('*')])])).toBeUndefined()
  expect(groupId(guessed, [group('f', [folder('*')])], { g: 'f' })).toBe('f')
})

test('R-RULE-7: assigning by hand groups that one session, not its neighbours', () => {
  const a = session('a')
  const b = session('b') // same folder, branch and kind of title
  const groups = [group('solo', [])]
  const buckets = bucketSessions([a, b], groups, { a: 'solo' }, HOME)
  expect(buckets.map((x) => [x.group?.id ?? 'Ungrouped', x.sessions.map((s) => s.id)])).toEqual([
    ['solo', ['a']],
    ['Ungrouped', ['b']],
  ])
})

test('R-RULE-8: an assignment wins over rules; removing it hands the session back to them', () => {
  const s = session('a')
  const groups = [group('rules', [folder('~/*')]), group('hand', [])]
  expect(groupId(s, groups, { a: 'hand' })).toBe('hand')
  expect(groupId(s, groups, {})).toBe('rules')
})

test('R-RULE-8: an assignment to a group that no longer exists is ignored', () => {
  const s = session('a')
  expect(groupId(s, [group('rules', [folder('~/*')])], { a: 'deleted' })).toBe('rules')
  // An inherited key is not an assignment.
  expect(groupId(session('toString'), [], {})).toBeUndefined()
})
