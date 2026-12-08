// The /groups list (P4 tasks 1 to 4, SPEC §4.5, R-CLR-*, R-SET-1). Keys at
// the prompt and edits of the box can't be raised under `claude plugin test`
// (the kit's `$` has no `ui.key` or `prompt.edit`), so what a key does is
// tested on the pure decisions in hooks/ui/model.ts, and the plugin is run end
// to end where the kit reaches: `/groups` opens the list and the band draws it.
// The owner walkthrough (P4 task 9) checks the keys in a real session.

import { expect, test } from 'claude-code/testing'

import { layout, plainLines, TERMINAL_COLOR, EMOJI_MARKER } from '../hooks/ui/lines'
import {
  afterAssign,
  ASSIGN_KEY,
  BUSY_TEXT,
  buildView,
  initialState,
  reduceKey,
  relativeTime,
  resumePlan,
  shortFolder,
  withSearch,
  type Band,
  type KeyOutcome,
  type ListData,
  type ListState,
} from '../hooks/ui/model'
import { resumeCommand, shellQuote } from '../hooks/sessions/resume'
import { PALETTE } from '../hooks/store/config'
import type { Group, Session } from '../types'
import { band, bandLines } from './fixtures/band'
import { HOME, startPlugin } from './fixtures/plugin'
import { API, fixtureTree, SCENARIOS, WEB } from './fixtures/sessions'

// --- Synthetic list data ---------------------------------------------------------

const NOW = Date.UTC(2026, 11, 8, 12)
const HOUR = 3600 * 1000

function chat(id: string, title: string, hoursAgo: number, over: Partial<Session> = {}): Session {
  return { id, project: '-work-api', folder: `${HOME}/work/api`, branch: 'main', title, lastActiveMs: NOW - hoursAgo * HOUR, ...over }
}

const backend: Group = { id: 'g1', name: 'Backend', color: 'blue', rules: [{ kind: 'branch', pattern: 'main' }] }
const web: Group = { id: 'g2', name: 'Web', color: 'default', rules: [{ kind: 'folder', pattern: '~/work/web*' }] }
const empty: Group = { id: 'g3', name: 'Empty', color: 'red', rules: [] }

/** Twelve Backend chats (numbers run 1–9, 0), two Web chats in another project, two Ungrouped. */
const SESSIONS: Session[] = [
  chat('cur', 'Current chat', 0),
  ...Array.from({ length: 11 }, (_, i) => chat(`b${i + 1}`, `Backend chat ${i + 1}`, i + 1)),
  chat('w1', 'Landing page', 2, { project: '-work-web', folder: `${HOME}/work/web`, branch: 'design' }),
  chat('w2', 'Pricing table', 30, { project: '-work-web', folder: `${HOME}/work/web`, branch: undefined }),
  chat('u1', 'Loose notes', 50, { branch: 'notes' }),
  chat('u2', 'Old idea', 24 * 40, { branch: 'idea' }),
]

function data(over: Partial<ListData> = {}): ListData {
  return {
    sessions: SESSIONS,
    groups: [backend, web, empty],
    assignments: {},
    home: HOME,
    currentId: 'cur',
    currentProject: '-work-api',
    currentFolder: `${HOME}/work/api`,
    backId: undefined,
    now: NOW,
    markerStyle: 'symbols',
    ...over,
  }
}

const BAND: Band = { maxRows: 40, isWorking: false }

function press(d: ListData, s: ListState, ...keys: string[]): ListState {
  let state = s
  for (const key of keys) {
    const out = reduceKey(d, state, key === 'shift+tab' ? { key: 'tab', shift: true } : { key }, BAND)
    if (out.kind !== 'state') throw new Error(`${key} gave ${out.kind}`)
    state = out.state
  }

  return state
}

const lines = (d: ListData, s: ListState, maxRows = 40) => plainLines(layout(d, s, maxRows).blocks)
const cursorLine = (d: ListData, s: ListState) => lines(d, s).find((l) => l.startsWith('❯'))

// --- R-PNL-2, R-PNL-3, R-PNL-5: what the list shows when it opens ----------------

test('R-PNL-2: the first line says where you are: the folder and the chat', () => {
  const d = data()
  expect(lines(d, initialState(d))[0]).toBe('Session Groups · ~/work/api · ◆ Current chat')
  // A chat not listed yet (no conversation) is still named.
  const fresh = data({ currentId: 'new' })
  expect(lines(fresh, initialState(fresh))[0]).toBe('Session Groups · ~/work/api · ◆ this chat')
})

test('R-PNL-2: every group has a header with its marker, name and count; Ungrouped last; empty groups too', () => {
  const d = data()
  const headers = lines(d, initialState(d)).filter((l) => /[▾▸]/.test(l))
  expect(headers).toEqual(['  ▾ ● Backend  12', '  ▸ ● Web  2', '  ▸ ● Empty  0', '  ▸   Ungrouped  2'])
})

test('R-PNL-3: an open group lists its chats newest first: number, mark, title, branch, time', () => {
  const d = data()
  const shown = lines(d, initialState(d))
  expect(shown).toContain('❯ ▎ 1 ◆ Current chat · main · now')
  expect(shown).toContain('  ▎ 2   Backend chat 1 · main · 1h ago')
  expect(shown).toContain('  ▎ 0   Backend chat 9 · main · 9h ago')
  // Past the tenth, no number.
  expect(shown).toContain('  ▎     Backend chat 10 · main · 10h ago')
  // ↗ marks a chat of another folder.
  const all = data({ currentId: 'u1' })
  const web = press(all, initialState(all), 'up', 'up', 'up', 'right')
  expect(lines(all, web)).toContain('  ▎ 1 ↗ Landing page · design · 2h ago')
  expect(lines(all, web)).toContain('  ▎ 2 ↗ Pricing table · 1d ago')
})

test('R-PNL-5: on open, only the group holding the current chat is open, the cursor on that chat (D-27)', () => {
  const d = data()
  const s = initialState(d)
  expect([...s.expanded]).toEqual(['g1'])
  expect(s.cursor).toBe('chat:cur')
  // The current chat Ungrouped: Ungrouped opens.
  const loose = data({ currentId: 'u1' })
  expect([...initialState(loose).expanded]).toEqual(['ungrouped'])
  // A chat assigned by hand opens the group it is assigned to (R-RULE-8).
  const assigned = data({ assignments: { cur: 'g3' } })
  expect([...initialState(assigned).expanded]).toEqual(['g3'])
})

// --- R-PNL-4: keys ---------------------------------------------------------------

test('R-PNL-4: ↑↓ move the cursor and stop at the ends; Tab jumps to the next group, round to the first', () => {
  const d = data()
  const s = initialState(d)
  expect(cursorLine(d, press(d, s, 'down'))).toBe('❯ ▎ 2   Backend chat 1 · main · 1h ago')
  expect(cursorLine(d, press(d, s, 'up'))).toBe('❯ ▾ ● Backend  12')
  expect(cursorLine(d, press(d, s, 'up', 'up', 'up'))).toBe('❯ ▾ ● Backend  12')
  expect(cursorLine(d, press(d, s, 'tab'))).toBe('❯ ▸ ● Web  2')
  expect(cursorLine(d, press(d, s, 'tab', 'tab', 'tab'))).toBe('❯ ▸   Ungrouped  2')
  expect(cursorLine(d, press(d, s, 'tab', 'tab', 'tab', 'tab'))).toBe('❯ ▾ ● Backend  12')
  expect(cursorLine(d, press(d, s, 'shift+tab'))).toBe('❯ ▾ ● Backend  12')
  expect(cursorLine(d, press(d, s, 'shift+tab', 'shift+tab'))).toBe('❯ ▸   Ungrouped  2')
  // Down to the last item, and no further.
  const end = press(d, s, ...Array.from({ length: 30 }, () => 'down'))
  expect(cursorLine(d, end)).toBe('❯ ▸   Ungrouped  2')
})

test('R-PNL-4: Enter opens or closes a group; ←→ close and open it while the search is empty', () => {
  const d = data()
  const onWeb = press(d, initialState(d), 'tab')
  const opened = reduceKey(d, onWeb, { key: 'return' }, BAND)
  expect(opened.kind === 'state' && [...opened.state.expanded].sort()).toEqual(['g1', 'g2'])
  const st = (o: KeyOutcome) => (o.kind === 'state' ? o.state : onWeb)
  expect([...st(reduceKey(d, st(opened), { key: 'return' }, BAND)).expanded]).toEqual(['g1'])
  expect([...press(d, onWeb, 'right').expanded].sort()).toEqual(['g1', 'g2'])
  // ← on a chat closes its group and puts the cursor on the header.
  const closed = press(d, initialState(d), 'left')
  expect([...closed.expanded]).toEqual([])
  expect(cursorLine(d, closed)).toBe('❯ ▸ ● Backend  12')
})

test('R-PNL-4: digits pick a chat within the cursor’s group, 0 the tenth, only while the search is empty (D-26)', () => {
  const d = data()
  const s = initialState(d)
  expect(reduceKey(d, s, { key: '2' }, BAND)).toMatchObject({ kind: 'resume', id: 'b1' })
  expect(reduceKey(d, s, { key: '0' }, BAND)).toMatchObject({ kind: 'resume', id: 'b9' })
  // On a closed group's header there is nothing to pick.
  const onWeb = press(d, s, 'tab')
  expect(reduceKey(d, onWeb, { key: '1' }, BAND)).toEqual({ kind: 'state', state: onWeb })
  // Open, the numbers count in that group.
  expect(reduceKey(d, press(d, onWeb, 'right'), { key: '2' }, BAND)).toMatchObject({ kind: 'resume', id: 'w2' })
  // With text in the search, a digit is typed.
  const searching = withSearch(d, s, 'chat', 4)
  expect(reduceKey(d, searching, { key: '2' }, BAND)).toEqual({ kind: 'pass' })
})

test('R-PNL-4: Esc closes the list; Enter on a chat resumes it; other keys and Ctrl/Meta shortcuts go to the prompt box', () => {
  const d = data()
  const s = initialState(d)
  expect(reduceKey(d, s, { key: 'escape' }, BAND)).toEqual({ kind: 'close' })
  expect(reduceKey(d, press(d, s, 'down'), { key: 'return' }, BAND)).toMatchObject({ kind: 'resume', id: 'b1' })
  for (const key of ['a', 'space', 'backspace', '/', 'home']) expect(reduceKey(d, s, { key }, BAND)).toEqual({ kind: 'pass' })
  expect(reduceKey(d, s, { key: 'a', ctrl: true }, BAND)).toEqual({ kind: 'pass' })
  expect(reduceKey(d, s, { key: 'up', meta: true }, BAND)).toEqual({ kind: 'pass' })
})

test('R-PNL-4: the list scrolls with the cursor and never takes more rows than the band has', () => {
  const d = data()
  let s = press(d, initialState(d), 'tab', 'tab', 'tab', 'right', 'shift+tab', 'shift+tab', 'right', 'shift+tab', 'right')
  for (const maxRows of [10, 14, 20]) {
    let state: ListState = { ...s, cursor: 'group:g1', top: 0 }
    for (let i = 0; i < 25; i += 1) {
      const { blocks, state: kept } = layout(d, state, maxRows)
      const shown = plainLines(blocks)
      expect([maxRows, i, shown.length <= maxRows]).toEqual([maxRows, i, true])
      expect([maxRows, i, shown.some((l) => l.startsWith('❯'))]).toEqual([maxRows, i, true])
      state = press(d, kept, 'down')
    }
    expect(plainLines(layout(d, state, maxRows).blocks).at(-1)).toMatch(/^ {2}↑ \d+ more/)
  }
  s = initialState(d)
  expect(plainLines(layout(d, s, 10).blocks).at(-1)).toMatch(/↓ \d+ more$/)
})

// --- R-PNL-6 to R-PNL-8: resuming -------------------------------------------------

test('R-PNL-6 to R-PNL-8: a chat of this project loads; another project shows its command; busy explains', () => {
  const d = data()
  const find = (id: string) => SESSIONS.find((s) => s.id === id)
  expect(resumePlan(d, 'b1', find('b1'), BAND, resumeCommand)).toEqual({ kind: 'load', id: 'b1' })
  expect(resumePlan(d, 'cur', find('cur'), BAND, resumeCommand)).toEqual({ kind: 'close' })
  expect(resumePlan(d, 'w1', find('w1'), BAND, resumeCommand)).toEqual({
    kind: 'notice',
    notice: { tone: 'info', text: `«Landing page» is in another folder. To resume it, run: cd '${HOME}/work/web' && claude --resume w1` },
  })
  expect(resumePlan(d, 'b1', find('b1'), { ...BAND, isWorking: true }, resumeCommand)).toEqual({ kind: 'notice', notice: { tone: 'warning', text: BUSY_TEXT } })
  // With the project unknown, the folder decides.
  expect(resumePlan(data({ currentProject: undefined }), 'w1', find('w1'), BAND, resumeCommand).kind).toBe('notice')
  expect(resumePlan(data({ currentProject: undefined }), 'b1', find('b1'), BAND, resumeCommand).kind).toBe('load')
})

test('R-PNL-7: the resume command quotes the folder for the shell', () => {
  expect(shellQuote("it's here")).toBe(`'it'\\''s here'`)
  expect(resumeCommand({ id: 'x1', folder: '/synthetic/a b/$HOME' })).toBe(`cd '/synthetic/a b/$HOME' && claude --resume x1`)
})

// --- R-PNL-9: search ---------------------------------------------------------------

test('R-PNL-9: the search filters by title, group name, folder and branch, ignoring case', () => {
  const d = data()
  const s = initialState(d)
  const titles = (text: string) => buildView(d, withSearch(d, s, text, text.length)).items.filter((i) => i.kind === 'chat').map((i) => (i.kind === 'chat' ? i.session.id : ''))
  expect(titles('PRICING')).toEqual(['w2'])
  expect(titles('web')).toEqual(['w1', 'w2']) // the group name and the folder
  expect(titles('notes')).toEqual(['u1']) // the branch
  expect(titles('  landing   page ')).toEqual(['w1']) // spaces around and between collapse
  // Groups with a match are listed open, others left out; numbers give way to typing.
  const shown = lines(d, withSearch(d, s, 'idea', 4))
  expect(shown.filter((l) => /[▾▸]/.test(l))).toEqual(['  ▾   Ungrouped  1'])
  expect(shown).toContain('❯ ▎     Old idea · idea · 1mo ago'.replace('▎', ' '))
})

test('R-PNL-9: no match shows one line saying so; the search field shows the text and its caret', () => {
  const d = data()
  const s = withSearch(d, initialState(d), 'zebra', 2)
  const shown = lines(d, s)
  expect(shown).toContain('  No chat matches “zebra”.')
  expect(shown).toContain('│ ⌕ zebra')
  const styled = layout(d, s, 40).blocks.find((b) => b.kind === 'search')?.segments
  expect(styled).toEqual([
    { text: '⌕ ', dim: true },
    { text: 'ze', color: 'claude', bold: true },
    { text: 'b', color: 'claude', bold: true, inverse: true },
    { text: 'ra', color: 'claude', bold: true },
  ])
  // Empty, it invites typing.
  expect(lines(d, initialState(d))).toContain('│ ⌕   Type to search titles, groups, folders and branches')
})

test('R-PNL-9: a changed search puts the cursor on the first match; cleared, back on this chat; ←→ then move the caret', () => {
  const d = data()
  const s = withSearch(d, initialState(d), 'pricing', 7)
  expect(s.cursor).toBe('chat:w2')
  expect(withSearch(d, s, '', 0).cursor).toBe('chat:cur')
  expect(reduceKey(d, s, { key: 'left' }, BAND)).toEqual({ kind: 'pass' })
  expect(reduceKey(d, s, { key: 'right' }, BAND)).toEqual({ kind: 'pass' })
  // Only the caret moved: the cursor stays.
  expect(withSearch(d, { ...s, cursor: 'chat:w2' }, 'pricing', 3)).toMatchObject({ caret: 3, cursor: 'chat:w2' })
})

// --- R-PNL-10, R-PNL-11 ----------------------------------------------------------

test('R-PNL-10: with no groups, one line explains /groups new, /groups rule and /groups add', () => {
  const d = data({ groups: [] })
  const body = lines(d, initialState(d)).slice(5)
  expect(body).toEqual(['  No groups yet. /groups new <name> makes one; /groups rule <group> folder|branch|name <pattern> fills it; /groups add <group> puts this chat in it.'])
})

test('R-PNL-11: the first row goes back to the previous chat, and Enter on it resumes that chat', () => {
  const d = data({ backId: 'b3' })
  const s = initialState(d)
  expect(lines(d, s)[5]).toBe('  ↩ Back to the previous session · Backend chat 3')
  const onBack = press(d, s, 'up', 'up')
  expect(cursorLine(d, onBack)).toBe('❯ ↩ Back to the previous session · Backend chat 3')
  expect(reduceKey(d, onBack, { key: 'return' }, BAND)).toMatchObject({ kind: 'resume', id: 'b3' })
  // No back row when there is nowhere else to go, or while searching.
  expect(lines(data({ backId: 'cur' }), s).some((l) => l.includes('↩'))).toBe(false)
  expect(lines(d, withSearch(d, s, 'b', 1)).some((l) => l.includes('↩'))).toBe(false)
})

// --- R-RULE-8 from the list (task 5, D-41 Proposed) ------------------------------

test('R-RULE-8: Ctrl+X G on a chat opens a group picker, on its group; ↑↓ move, Enter or a digit put it there, Esc cancels', () => {
  const d = data()
  const s = press(d, initialState(d), 'down') // Backend chat 1
  const opened = reduceKey(d, s, { key: ASSIGN_KEY }, BAND)
  if (opened.kind !== 'state') throw new Error('no picker')
  expect(opened.state.picker).toEqual({ sessionId: 'b1', cursor: 0 })
  const picker = opened.state
  expect(lines(d, picker).slice(5)).toEqual([
    '  Put «Backend chat 1» in a group, by hand:',
    '❯ 1 ● Backend',
    '  2 ● Web',
    '  3 ● Empty',
  ])
  expect(reduceKey(d, picker, { key: '2' }, BAND)).toEqual({ kind: 'assign', sessionId: 'b1', groupId: 'g2' })
  const down = reduceKey(d, picker, { key: 'down' }, BAND)
  expect(down.kind === 'state' && reduceKey(d, down.state, { key: 'return' }, BAND)).toEqual({ kind: 'assign', sessionId: 'b1', groupId: 'g2' })
  expect(reduceKey(d, picker, { key: 'escape' }, BAND)).toEqual({ kind: 'state', state: { ...picker, picker: undefined } })
  // While it is open, typing goes nowhere: not into the search, not to the list.
  for (const key of ['a', 'tab', 'left', '9', 'space']) expect(reduceKey(d, picker, { key }, BAND)).toEqual({ kind: 'state', state: picker })
  // On a header, or with no groups, the key does nothing.
  const onHeader = press(d, initialState(d), 'up')
  expect(reduceKey(d, onHeader, { key: ASSIGN_KEY }, BAND)).toEqual({ kind: 'state', state: onHeader })
})

test('R-RULE-8: a chat assigned by hand can go back to its rules from the picker; afterwards its new group is open, the cursor on it', () => {
  const d = data({ assignments: { b1: 'g3' } })
  const s = { ...initialState(d), cursor: 'chat:b1', expanded: new Set(['g3']) }
  const opened = reduceKey(d, s, { key: ASSIGN_KEY }, BAND)
  if (opened.kind !== 'state') throw new Error('no picker')
  expect(opened.state.picker).toEqual({ sessionId: 'b1', cursor: 2 })
  expect(lines(d, opened.state)).toContain('❯ 3 ● Empty  (now, by hand)')
  expect(lines(d, opened.state)).toContain('  4 ↩ Back to its rules')
  expect(reduceKey(d, opened.state, { key: '4' }, BAND)).toEqual({ kind: 'assign', sessionId: 'b1', groupId: undefined })

  const moved = afterAssign(data(), initialState(data()), 'u1', 'g2')
  expect(moved.data.assignments).toEqual({ u1: 'g2' })
  expect([...moved.state.expanded].sort()).toEqual(['g1', 'g2'])
  expect(cursorLine(moved.data, moved.state)).toBe('❯ ▎ 3   Loose notes · notes · 2d ago') // Web, newest first
  const back = afterAssign(moved.data, moved.state, 'u1', undefined)
  expect(back.data.assignments).toEqual({})
  expect([...back.state.expanded].sort()).toEqual(['g1', 'g2', 'ungrouped'])
})

// --- R-CLR-1 to R-CLR-3, R-SET-1 ---------------------------------------------------

test('R-CLR-1, R-CLR-2: every color has a terminal color; orange is the theme key claude; default is soft (D-38)', () => {
  expect(Object.keys(TERMINAL_COLOR)).toEqual([...PALETTE])
  expect(TERMINAL_COLOR.orange).toBe('claude')
  expect(TERMINAL_COLOR.default).toBe('subtle')
  expect(new Set(Object.values(TERMINAL_COLOR)).size).toBe(PALETTE.length)
})

test('R-CLR-1, R-CLR-3: a blank line before each group, the name bold in its color, a bar in its color on each chat; default and Ungrouped stay apart', () => {
  const d = data({ currentId: 'w1' })
  const { blocks } = layout(d, press(d, initialState(d), 'tab', 'tab', 'right'), 40)
  const shown = plainLines(blocks)
  for (const name of ['Backend', 'Web', 'Empty', 'Ungrouped']) {
    const at = shown.findIndex((l) => l.includes(` ${name}  `))
    expect([name, shown[at - 1]]).toEqual([name, ' '])
  }
  const seg = (text: string) => blocks.flatMap((b) => b.segments).find((s) => s.text === text)
  expect(seg('Backend')).toEqual({ text: 'Backend', bold: true, color: 'blue' })
  // default: bold in the text color, its marker and bar soft.
  expect(seg('Web')).toEqual({ text: 'Web', bold: true })
  const webLine = blocks.find((b) => b.key === 'chat:w1')?.segments ?? []
  expect(webLine[1]).toEqual({ text: '▎ ', color: 'subtle' })
  // Ungrouped: dim, no marker, no bar.
  expect(seg('Ungrouped')).toEqual({ text: 'Ungrouped', dim: true })
  const loose = blocks.find((b) => b.key === 'group:ungrouped')?.segments ?? []
  expect(loose[2]).toEqual({ text: '  ' })
})

test('R-SET-1: marker_style emoji draws each group’s emoji in place of the colored dot', () => {
  const d = data({ markerStyle: 'emoji' })
  const headers = lines(d, initialState(d)).filter((l) => /[▾▸]/.test(l))
  expect(headers).toEqual(['  ▾ 🔵 Backend  12', `  ▸ ${EMOJI_MARKER.default} Web  2`, '  ▸ 🔴 Empty  0', '  ▸   Ungrouped  2'])
  expect(Object.keys(EMOJI_MARKER)).toEqual([...PALETTE])
})

test('relative times and folders read short', () => {
  expect([0, 59, 60, 3599, 3600, 86399, 86400, 6 * 86400, 7 * 86400, 29 * 86400, 30 * 86400, 364 * 86400, 365 * 86400].map((s) => relativeTime(0, s * 1000))).toEqual(
    ['now', 'now', '1m ago', '59m ago', '1h ago', '23h ago', '1d ago', '6d ago', '1w ago', '4w ago', '1mo ago', '12mo ago', '1y ago'],
  )
  expect(shortFolder(`${HOME}/work`, HOME)).toBe('~/work')
  expect(shortFolder(HOME, `${HOME}/`)).toBe('~')
  expect(shortFolder(`${HOME}x/work`, HOME)).toBe(`${HOME}x/work`)
})

// --- End to end through the plugin -----------------------------------------------

test('R-PNL-1: /groups alone opens the list in the band, with no text in the transcript', async ($, on) => {
  const full = SCENARIOS.find((s) => s.expected?.title === 'Payments API')
  if (!full) throw new Error('no scenario')
  const p = await startPlugin($, on, { tree: fixtureTree(), sessionId: full.id })
  const before = await $.ui.mount(band())
  expect(await before.find({ type: 'Text' })).toBeUndefined()
  await before.unmount()

  await p.run('new Backend blue')
  await p.run('rule Backend folder /synthetic/work/acme-api')
  expect(await p.run('')).toBe('')
  expect(p.answers.at(-1)).toEqual({})

  const ui = await $.ui.mount(band())
  const shown = bandLines(await ui.drawn())
  expect(shown[0]).toBe('Session Groups · /synthetic/work/acme-api · ◆ Payments API')
  expect(shown.some((l) => l.startsWith('  ▾ ● Backend  '))).toBe(true)
  expect(shown.some((l) => l.startsWith('❯ ▎ 1 ◆ Payments API · main'))).toBe(true)
  // Ungrouped last, closed.
  expect(shown.filter((l) => /[▾▸]/.test(l)).at(-1)).toMatch(/^ {2}▸ {3}Ungrouped {2}\d+$/)
  await ui.unmount()
})

test('R-PNL-1: the list yields the band to a survey, and draws only on the terminal', async ($, on) => {
  const p = await startPlugin($, on, { tree: fixtureTree() })
  await p.run('new Backend')
  await p.run('')
  for (const props of [band(30, { hasSurvey: true }), band(30, { surface: 'desktop' })]) {
    const ui = await $.ui.mount(props)
    expect(await ui.find({ type: 'Text' })).toBeUndefined()
    await ui.unmount()
  }
})

test('R-PNL-11: /groups back answers first, then loads the chat left once its hook has returned (F-57)', async ($, on) => {
  const [a, b] = SCENARIOS.filter((s) => s.expected && s.project === API.dir)
  if (!a?.expected || !b?.expected) throw new Error('no scenarios')
  const store = { config: { version: 1, nextId: 1, groups: [], assignments: {}, back: { sessionId: b.id } } }
  const p = await startPlugin($, on, { tree: fixtureTree(), sessionId: a.id, store, load: { skip: 'a hook said no' } })
  expect(await p.run('back')).toBe(`Going back to «${b.expected.title}»…`)
  // Nothing loads while the command's hook still answers.
  await p.clock.advance(299)
  expect(p.loads).toEqual([])
  await p.clock.advance(1)
  expect(p.loads).toEqual([b.id])
  // A load that didn't happen says why and keeps the way back as it was.
  expect(p.toasts.at(-1)).toBe('Not back: a hook said no')
  expect(await p.run('back')).toBe(`Going back to «${b.expected.title}»…`)
  // A loaded chat (owner walkthrough, F-92) toasts "Back in …" and points the way back to the chat left.
})

test('R-PNL-11, R-PNL-7: /groups back to a chat of another project shows its command', async ($, on) => {
  const other = SCENARIOS.find((s) => s.expected && s.project === WEB.dir)
  const here = SCENARIOS.find((s) => s.expected && s.project === API.dir)
  if (!other?.expected || !here) throw new Error('no scenarios')
  const store = { config: { version: 1, nextId: 1, groups: [], assignments: {}, back: { sessionId: other.id } } }
  const p = await startPlugin($, on, { tree: fixtureTree(), sessionId: here.id, store })
  expect(await p.run('back')).toBe(`«${other.expected.title}» is in another folder. To go back to it, run: cd '${WEB.cwd}' && claude --resume ${other.id}`)
  await p.clock.advance(300)
  expect(p.loads).toEqual([])
})

test('R-PNL-8: /groups back while Claude Code refuses the load: a toast says to try again', async ($, on) => {
  const other = SCENARIOS.find((s) => s.expected && s.project === WEB.dir)
  if (!other) throw new Error('no scenario')
  const store = { config: { version: 1, nextId: 1, groups: [], assignments: {}, back: { sessionId: other.id } } }
  const busy = await startPlugin($, on, { tree: fixtureTree(), sessionId: 'here', cwd: WEB, store, load: 'rejects' })
  await busy.run('back')
  await busy.clock.advance(300)
  expect(busy.loads).toEqual([other.id])
  expect(busy.toasts.at(-1)).toContain('Could not go back now')
})

test('R-PNL-11: /groups back with nowhere to go says so', async ($, on) => {
  const p = await startPlugin($, on, { tree: fixtureTree() })
  expect(await p.run('back')).toContain('Nothing to go back to yet')
})
