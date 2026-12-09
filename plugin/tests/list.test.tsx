// The /groups list (P4 tasks 1 to 4, SPEC §4.5, R-CLR-*, R-SET-1). Keys at
// the prompt and edits of the box can't be raised under `claude plugin test`
// (the kit's `$` has no `ui.key` or `prompt.edit`), so what a key does is
// tested on the pure decisions in hooks/ui/model.ts, and the plugin is run end
// to end where the kit reaches: `/groups` opens the list and the band draws it.
// The owner walkthrough (P4 task 9) checks the keys in a real session.

import { expect, test } from 'claude-code/testing'

import { refusedText } from '../hooks/ui/list'
import { oneAtATime } from '../hooks/ui/once'

import { layout, plainLines, TERMINAL_COLOR, EMOJI_MARKER } from '../hooks/ui/lines'
import {
  afterAssign,
  ASSIGN_KEY,
  afterDelete,
  afterGroupEdit,
  afterRefusal,
  resumedText,
  CHAT_ONLY_TEXT,
  DELETE_KEY,
  GROUP_ONLY_TEXT,
  UNGROUPED_TEXT,
  MARK_KEY,
  markedOf,
  NO_TARGET_TEXT,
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
import { resumeCommand, resumeInstruction, shellQuote } from '../hooks/sessions/resume'
import { PALETTE } from '../hooks/store/config'
import { band, bandLines } from './fixtures/band'
import { chat, data, SESSIONS } from './fixtures/list-data'
import { HOME, startPlugin } from './fixtures/plugin'
import { API, fixtureTree, SCENARIOS, WEB } from './fixtures/sessions'

// --- Synthetic list data: tests/fixtures/list-data.ts ---------------------------

const BAND: Band = { maxRows: 40, isWorking: false }

function reduceAs(d: ListData, s: ListState, key: { key: string; shift?: true }): ListState {
  const out = reduceKey(d, s, key, BAND)
  if (out.kind !== 'state') throw new Error(`${key.key} gave ${out.kind}`)

  return out.state
}

function press(d: ListData, s: ListState, ...keys: string[]): ListState {
  let state = s
  for (const key of keys) {
    const out = reduceKey(d, state, key.startsWith('shift+') ? { key: key.slice('shift+'.length), shift: true } : { key }, BAND)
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
  // On a closed group's header nothing has that number: the digit starts a search (S-9 review).
  const onWeb = press(d, s, 'tab')
  expect(reduceKey(d, onWeb, { key: '1' }, BAND)).toEqual({ kind: 'pass' })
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
  for (const key of ['a', 'backspace', '/', 'home']) expect(reduceKey(d, s, { key }, BAND)).toEqual({ kind: 'pass' })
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
  expect(resumePlan(d, 'b1', find('b1'), BAND, resumeInstruction)).toEqual({ kind: 'load', id: 'b1' })
  expect(resumePlan(d, 'cur', find('cur'), BAND, resumeInstruction)).toEqual({ kind: 'close' })
  expect(resumePlan(d, 'w1', find('w1'), BAND, resumeInstruction)).toEqual({
    kind: 'notice',
    notice: { tone: 'info', text: `«Landing page» is in another folder. To resume it, run: cd '${HOME}/work/web' && claude --resume w1` },
  })
  expect(resumePlan(d, 'b1', find('b1'), { ...BAND, isWorking: true }, resumeInstruction)).toEqual({ kind: 'notice', notice: { tone: 'warning', text: BUSY_TEXT } })
  // With the project unknown, the folder decides.
  expect(resumePlan(data({ currentProject: undefined }), 'w1', find('w1'), BAND, resumeInstruction).kind).toBe('notice')
  expect(resumePlan(data({ currentProject: undefined }), 'b1', find('b1'), BAND, resumeInstruction).kind).toBe('load')
})

test('R-PNL-7: a chat whose folder was only guessed gets no cd into the guess, and is compared by its saved project name (S-9 review)', () => {
  // `/synthetic/work/my-app` saved as project `-synthetic-work-my-app`, no record with a cwd: the folder is a lossy guess.
  const guessed = chat('gx', 'Old notes', 5, { project: '-synthetic-work-my-app', folder: '/synthetic/work/my/app', folderIsGuess: true })
  const sessions = [...SESSIONS, guessed]
  // Current project unknown, standing in /synthetic/work/my-app: the guessed chat is this folder's, so it loads.
  expect(resumePlan(data({ sessions, currentProject: undefined, currentFolder: '/synthetic/work/my-app' }), 'gx', guessed, BAND, resumeInstruction)).toEqual({ kind: 'load', id: 'gx' })
  // From elsewhere: no `cd` into a folder that may not exist.
  const plan = resumePlan(data({ sessions }), 'gx', guessed, BAND, resumeInstruction)
  expect(plan.kind).toBe('notice')
  const text = plan.kind === 'notice' ? plan.notice.text : ''
  expect(text).not.toContain('cd ')
  expect(text).toContain('claude --resume gx')
  // A known folder keeps its exact command.
  expect(resumeInstruction({ id: 'x1', folder: '/synthetic/a b' })).toBe(`run: cd '/synthetic/a b' && claude --resume x1`)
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

test('R-PNL-9: a chat with no title reads and is found as "Untitled", not by its ID; a chat outside git shows no branch (F-96)', () => {
  const d = data({ sessions: [chat('n1', 'n1000000', 1, { isUntitled: true, branch: undefined }), ...SESSIONS] })
  const s = withSearch(d, initialState(d), 'untitled', 8)
  expect(lines(d, s).slice(6)).toEqual(['  ▾   Ungrouped  1', '❯       Untitled · 1h ago'])
  expect(lines(d, withSearch(d, initialState(d), 'n1000', 5))).toContain('  No chat matches “n1000”.')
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

// --- R-RULE-8 from the list (task 5, D-41, D-42) ----------------------------------

test('R-RULE-8: Ctrl+X X on a chat opens a group picker, on its group; ↑↓ move, Enter or a digit put it there, Esc cancels', () => {
  const d = data()
  const s = press(d, initialState(d), 'down') // Backend chat 1
  const opened = reduceKey(d, s, { key: ASSIGN_KEY }, BAND)
  if (opened.kind !== 'state') throw new Error('no picker')
  expect(ASSIGN_KEY).toBe('ctrl+x x')
  expect(opened.state.picker).toEqual({ sessionIds: ['b1'], cursor: 0 })
  const picker = opened.state
  expect(lines(d, picker).slice(5)).toEqual([
    '  Put «Backend chat 1» in a group, by hand:',
    '❯ 1 ● Backend',
    '  2 ● Web',
    '  3 ● Empty',
    '  4 + New group…',
  ])
  expect(reduceKey(d, picker, { key: '2' }, BAND)).toEqual({ kind: 'assign', sessionIds: ['b1'], groupId: 'g2' })
  const down = reduceKey(d, picker, { key: 'down' }, BAND)
  expect(down.kind === 'state' && reduceKey(d, down.state, { key: 'return' }, BAND)).toEqual({ kind: 'assign', sessionIds: ['b1'], groupId: 'g2' })
  expect(reduceKey(d, picker, { key: 'escape' }, BAND)).toEqual({ kind: 'state', state: { ...picker, picker: undefined } })
  // While it is open, typing goes nowhere: not into the search, not to the list.
  for (const key of ['a', 'tab', 'left', '9', 'space']) expect(reduceKey(d, picker, { key }, BAND)).toEqual({ kind: 'state', state: picker })
  // On a header with nothing marked, it says what to do instead.
  const onHeader = press(d, initialState(d), 'up')
  expect(reduceKey(d, onHeader, { key: ASSIGN_KEY }, BAND)).toEqual({ kind: 'state', state: { ...onHeader, notice: { tone: 'info', text: NO_TARGET_TEXT } } })
})

test('R-RULE-8: a chat assigned by hand can leave its group, back to its rules; afterwards its new group is open, the cursor on it', () => {
  const d = data({ assignments: { b1: 'g3' } })
  const s = { ...initialState(d), cursor: 'chat:b1', expanded: new Set(['g3']) }
  const opened = reduceKey(d, s, { key: ASSIGN_KEY }, BAND)
  if (opened.kind !== 'state') throw new Error('no picker')
  expect(opened.state.picker).toEqual({ sessionIds: ['b1'], cursor: 2 })
  expect(lines(d, opened.state)).toContain('❯ 3 ● Empty  (now, by hand)')
  expect(lines(d, opened.state)).toContain('  4 ↩ Out of its group, back to its rules')
  expect(reduceKey(d, opened.state, { key: '4' }, BAND)).toEqual({ kind: 'assign', sessionIds: ['b1'], groupId: undefined })

  const moved = afterAssign(data(), initialState(data()), ['u1'], 'g2')
  expect(moved.data.assignments).toEqual({ u1: 'g2' })
  expect([...moved.state.expanded].sort()).toEqual(['g1', 'g2'])
  expect(cursorLine(moved.data, moved.state)).toBe('❯ ▎ 3   Loose notes · notes · 2d ago') // Web, newest first
  const back = afterAssign(moved.data, moved.state, ['u1'], undefined)
  expect(back.data.assignments).toEqual({})
  expect([...back.state.expanded].sort()).toEqual(['g1', 'g2', 'ungrouped'])
})

test('R-PNL-12, D-42: Ctrl+X M marks or unmarks the chat under the cursor; Shift+↑↓ marks as it moves; marks stay while the search changes; Esc unmarks first', () => {
  const d = data()
  let s = press(d, initialState(d), 'down') // Backend chat 1
  s = reduceAs(d, s, { key: MARK_KEY })
  expect([...markedOf(s)]).toEqual(['b1'])
  expect(cursorLine(d, s)).toBe('❯ ▎ 2   ✓ Backend chat 1 · main · 1h ago')
  expect(lines(d, s)[1]).toBe('1 marked · Space actions · Shift+↑↓ mark · Esc unmark')
  // While searching, Space types, so the hint names the chords.
  expect(lines(d, withSearch(d, s, 'chat', 4))[1]).toBe('1 marked · Ctrl+X M or Shift+↑↓ mark · Ctrl+X X group · Esc unmark')
  expect(markedOf(reduceAs(d, s, { key: MARK_KEY })).size).toBe(0)
  // Shift+↓ twice: b1 (already), b2, b3.
  s = press(d, s, 'shift+down', 'shift+down')
  expect([...markedOf(s)].sort()).toEqual(['b1', 'b2', 'b3'])
  // A header is never marked.
  expect([...markedOf(press(d, initialState(d), 'shift+up'))]).toEqual(['cur'])
  // The search can change; the marks stay, and a chat found by it can join.
  s = withSearch(d, s, 'loose', 5)
  s = reduceAs(d, s, { key: MARK_KEY })
  expect([...markedOf(s)].sort()).toEqual(['b1', 'b2', 'b3', 'u1'])
  // Esc: first the marks go, then the list closes.
  const unmarked = reduceAs(d, s, { key: 'escape' })
  expect(markedOf(unmarked).size).toBe(0)
  expect(reduceKey(d, unmarked, { key: 'escape' }, BAND)).toEqual({ kind: 'close' })
})

test('R-PNL-12, D-42: with chats marked, Ctrl+X X moves them all, or takes them out of their groups; then the marks clear and each chat’s group opens', () => {
  // b2 is in Backend by hand, b1 and b3 by its rule.
  const d = data({ assignments: { b2: 'g1' } })
  let s = press(d, initialState(d), 'down')
  s = press(d, s, 'shift+down', 'shift+down') // b1, b2, b3
  const opened = reduceKey(d, s, { key: ASSIGN_KEY }, BAND)
  if (opened.kind !== 'state' || !opened.state.picker) throw new Error('no picker')
  expect([...opened.state.picker.sessionIds].sort()).toEqual(['b1', 'b2', 'b3'])
  // All three are in Backend now: the picker opens on it.
  expect(opened.state.picker.cursor).toBe(0)
  const mixed = reduceKey(d, { ...s, marked: new Set(['b1', 'w1']) }, { key: ASSIGN_KEY }, BAND)
  expect(mixed.kind === 'state' && mixed.state.picker?.cursor).toBe(0)
  const allWeb = reduceKey(d, { ...s, marked: new Set(['w1', 'w2']) }, { key: ASSIGN_KEY }, BAND)
  expect(allWeb.kind === 'state' && allWeb.state.picker?.cursor).toBe(1)
  expect(lines(d, opened.state).slice(5)).toEqual([
    '  Put 3 chats in a group, by hand:',
    '❯ 1 ● Backend',
    '  2 ● Web',
    '  3 ● Empty',
    '  4 ↩ Out of their groups, back to their rules',
    '  5 + New group…',
  ])
  const out = reduceKey(d, opened.state, { key: '2' }, BAND)
  if (out.kind !== 'assign') throw new Error('no assign')
  expect(out.groupId).toBe('g2')
  const after = afterAssign(d, opened.state, out.sessionIds, 'g2')
  expect(after.data.assignments).toEqual({ b1: 'g2', b2: 'g2', b3: 'g2' })
  expect(markedOf(after.state).size).toBe(0)
  expect(after.state.expanded.has('g2')).toBe(true)
  // The cursor stays where it was when several moved.
  expect(after.state.cursor).toBe(s.cursor)
  // Back to the rules: only b2 was by hand, so only b2 changes.
  const back = reduceKey(d, opened.state, { key: '4' }, BAND)
  expect(back.kind === 'assign' && back.groupId).toBe(undefined)
  expect(afterAssign(d, opened.state, ['b1', 'b2', 'b3'], undefined).data.assignments).toEqual({})
})

test('R-PNL-12, D-42: "+ New group" takes its name in the prompt box: typing edits it, Enter makes the group with the chats, Esc goes back and gives the search back', () => {
  const d = data()
  let s = withSearch(d, initialState(d), 'chat 1', 6)
  s = { ...s, cursor: 'chat:b1' }
  const opened = reduceKey(d, s, { key: ASSIGN_KEY }, BAND)
  if (opened.kind !== 'state') throw new Error('no picker')
  // Its digit (4), or ↓ to it and Enter: the box is emptied for the name.
  const naming = reduceKey(d, opened.state, { key: '4' }, BAND)
  expect(naming).toEqual({ kind: 'state', state: { ...opened.state, picker: { sessionIds: ['b1'], cursor: 3, naming: { name: '', caret: 0, search: 'chat 1' } } }, fill: '' })
  if (naming.kind !== 'state') throw new Error('no naming')
  expect(lines(d, naming.state)).toContain('❯ 4 + New group:   type its name')
  expect(lines(d, naming.state)[1]).toBe('Type its name · Enter make it and put it there · Esc back')
  // Typed keys go to the box (pass); the edit is mirrored into the name, not the search.
  for (const key of ['a', 'B', '7', 'space', 'backspace']) expect(reduceKey(d, naming.state, { key }, BAND)).toEqual({ kind: 'pass' })
  const typed = withSearch(d, naming.state, 'Clientes', 8)
  expect(typed.search).toBe('chat 1')
  expect(typed.picker?.naming).toEqual({ name: 'Clientes', caret: 8, search: 'chat 1' })
  expect(lines(d, typed)).toContain('❯ 4 + New group: Clientes ')
  // Arrows don't leave the name; an empty name does nothing on Enter.
  expect(reduceKey(d, typed, { key: 'down' }, BAND)).toEqual({ kind: 'state', state: typed })
  expect(reduceKey(d, naming.state, { key: 'return' }, BAND)).toEqual({ kind: 'state', state: naming.state })
  expect(reduceKey(d, typed, { key: 'return' }, BAND)).toEqual({ kind: 'create', sessionIds: ['b1'], name: 'Clientes' })
  expect(reduceKey(d, typed, { key: 'escape' }, BAND)).toEqual({ kind: 'state', state: { ...typed, picker: { sessionIds: ['b1'], cursor: 3 } }, fill: 'chat 1' })
})

test('R-PNL-13, D-43: with the search empty, Space shows the actions bar; it stays while M, X, N and moving are used, until Esc or Space hide it', () => {
  const d = data()
  const onChat = press(d, initialState(d), 'down') // Backend chat 1
  const menu = reduceAs(d, onChat, { key: 'space' })
  expect(menu.menu).toBe(true)
  expect(lines(d, menu).at(-1)).toBe('┄ Space · M mark  X group  N new group  Space or Esc hide')
  expect(lines(d, menu)[1]).toBe('↑↓ move · Enter open/resume · ←→ fold · Tab next group · 1–9 pick · type to search · Esc hide actions')
  // M marks and the bar stays; ↓ then M marks the next one too.
  let s = reduceAs(d, menu, { key: 'm' })
  expect([s.menu, [...markedOf(s)]]).toEqual([true, ['b1']])
  expect(lines(d, s).at(-1)).toBe('┄ Space · M unmark  X group  N new group  Space or Esc hide')
  s = reduceAs(d, reduceAs(d, s, { key: 'down' }), { key: 'M' })
  expect([s.menu, [...markedOf(s)].sort()]).toEqual([true, ['b1', 'b2']])
  expect(lines(d, s)[1]).toBe('2 marked · ↑↓ move · Shift+↑↓ mark · Esc hide actions')
  expect(lines(d, s).at(-1)).toBe('┄ Space · M unmark  X group 2 chats  N new group  Space or Esc hide')
  // X: the picker for both; Esc there, or a move, and the bar is still shown.
  const x = reduceKey(d, s, { key: 'x' }, BAND)
  if (x.kind !== 'state' || !x.state.picker) throw new Error('no picker')
  expect([...x.state.picker.sessionIds].sort()).toEqual(['b1', 'b2'])
  expect(reduceAs(d, x.state, { key: 'escape' }).menu).toBe(true)
  expect(afterAssign(d, x.state, ['b1', 'b2'], 'g2').state.menu).toBe(true)
  // N: straight to the new group's name; Esc there closes the picker and gives the search back, the bar still shown.
  const n = reduceKey(d, menu, { key: 'n' }, BAND)
  expect(n).toEqual({ kind: 'state', state: { ...menu, picker: { sessionIds: ['b1'], cursor: 3, naming: { name: '', caret: 0, search: '' }, direct: true } }, fill: '' })
  if (n.kind !== 'state') throw new Error('no naming')
  expect(reduceKey(d, n.state, { key: 'escape' }, BAND)).toEqual({ kind: 'state', state: { ...menu, picker: undefined }, fill: '' })
  // Esc or Space hide it, marks kept; then Esc unmarks, then closes.
  expect(reduceAs(d, s, { key: 'escape' })).toEqual({ ...s, menu: undefined })
  expect(reduceAs(d, s, { key: 'space' })).toEqual({ ...s, menu: undefined })
  expect(cursorLine(d, reduceAs(d, menu, { key: 'down' }))).toBe('❯ ▎ 3   Backend chat 2 · main · 2h ago')
  // Another character goes to the box; the search it starts hides the bar.
  expect(reduceKey(d, menu, { key: 'q' }, BAND)).toEqual({ kind: 'pass' })
  expect(withSearch(d, menu, 'q', 1).menu).toBe(undefined)
})

test('R-PNL-13, D-45: Space types while searching; the bar shows a group’s actions on its header, none on Ungrouped’s, and its letters say where they work', () => {
  const d = data()
  const searching = withSearch(d, initialState(d), 'chat', 4)
  expect(reduceKey(d, searching, { key: 'space' }, BAND)).toEqual({ kind: 'pass' })
  const onHeader = reduceAs(d, press(d, initialState(d), 'up'), { key: 'space' })
  expect(onHeader.menu).toBe(true)
  expect(lines(d, onHeader).at(-1)).toBe('┄ Space · C color  R rename  D delete group  Space or Esc hide')
  // Chats' letters on a header, and a group's on a chat, change nothing and say where they work.
  for (const key of ['m', 'x', 'n']) expect(reduceAs(d, onHeader, { key })).toEqual({ ...onHeader, notice: { tone: 'info', text: CHAT_ONLY_TEXT } })
  const onChat = reduceAs(d, press(d, initialState(d), 'down'), { key: 'space' })
  for (const key of ['c', 'r', 'd']) expect(reduceAs(d, onChat, { key })).toEqual({ ...onChat, notice: { tone: 'info', text: GROUP_ONLY_TEXT } })
  // Ungrouped's header: nothing to do there.
  const onUngrouped = { ...initialState(d), cursor: 'group:ungrouped', menu: true as const }
  expect(lines(d, onUngrouped).at(-1)).toBe('┄ Space · Space or Esc hide')
  for (const key of ['m', 'x', 'n', 'c', 'r', 'd']) expect(reduceAs(d, onUngrouped, { key }).notice?.text).toBe(UNGROUPED_TEXT)
  // On the back row, N makes a group with the marked chats, or none.
  const back = data({ backId: 'b3' })
  const onBack = reduceAs(d, { ...initialState(back), cursor: 'back' }, { key: 'space' })
  const n = reduceAs(back, onBack, { key: 'n' })
  expect(n.picker).toEqual({ sessionIds: [], cursor: 0, naming: { name: '', caret: 0, search: '' }, direct: true })
  expect(lines(back, n).slice(5)).toEqual(['  Make a new group:', '❯ 1 + New group:   type its name'])
  expect(reduceKey(back, withSearch(back, n, 'Ideas', 5), { key: 'return' }, BAND)).toEqual({ kind: 'create', sessionIds: [], name: 'Ideas' })
})

test('R-PNL-14, D-44: D on a group asks first, at the foot of the band; D again or Enter deletes it, Esc keeps it', () => {
  const d = data({ assignments: { u1: 'g2' } })
  const s = reduceAs(d, { ...initialState(d), cursor: 'group:g2', menu: true as const }, { key: 'right' }) // Web's header, opened
  expect(cursorLine(d, s)).toBe('❯ ▾ ● Web  3')
  const asked = reduceAs(d, s, { key: 'd' })
  expect(asked.confirm).toEqual({ groupId: 'g2' })
  expect(lines(d, asked).at(-1)).toBe('┄ Delete group «Web»? Its rule goes with it. 1 chat put in it by hand goes back to its rules. No chat is deleted. D again or Enter delete · Esc keep')
  expect(lines(d, asked)[1]).toBe('D again or Enter delete the group · Esc keep it · any other key keeps it too')
  for (const key of ['d', 'D', 'return', DELETE_KEY]) expect(reduceKey(d, asked, { key }, BAND)).toEqual({ kind: 'delete-group', groupId: 'g2' })
  expect(reduceAs(d, asked, { key: 'escape' })).toEqual({ ...asked, confirm: undefined })
  // Any other key keeps the group and does its usual thing (the bar is still up).
  expect(cursorLine(d, reduceAs(d, asked, { key: 'down' }))).toBe('❯ ▎ 1 ↗ Landing page · design · 2h ago')
  // Deleted: its chats by hand go back to their rules, the cursor moves on, a notice says so.
  const after = afterDelete(d, asked, [d.groups[0], d.groups[2]].filter((g) => g !== undefined), {}, 'Web')
  expect(after.data.groups.map((g) => g.id)).toEqual(['g1', 'g3'])
  expect(after.state.confirm).toBe(undefined)
  expect(after.state.notice).toEqual({ tone: 'info', text: 'Deleted «Web», its rules and its chats put in it by hand. No chat was deleted.' })
  expect(cursorLine(after.data, after.state)).toBe('❯ ▸ ● Empty  0')
  // Ctrl+X D does the same while searching (Space types there); on a chat it says where it works.
  const found = { ...withSearch(d, initialState(d), 'web', 3), cursor: 'group:g2' }
  expect(reduceAs(d, found, { key: DELETE_KEY }).confirm).toEqual({ groupId: 'g2' })
  expect(reduceAs(d, { ...found, cursor: 'chat:w1' }, { key: DELETE_KEY }).notice?.text).toBe(GROUP_ONLY_TEXT)
})

test('R-PNL-15, D-45: C on a group picks its color from /color’s palette, on the one it has; ↑↓ and Enter or a digit choose, Esc cancels', () => {
  const d = data()
  const onBackend = { ...initialState(d), cursor: 'group:g1', menu: true as const }
  const picking = reduceAs(d, onBackend, { key: 'c' })
  expect(picking.groupEdit).toEqual({ kind: 'color', groupId: 'g1', cursor: 1 })
  expect(lines(d, picking)[1]).toBe('↑↓ move · Enter or 1–9 choose · Esc cancel')
  expect(lines(d, picking).slice(5, 9)).toEqual(['  Color for «Backend»:', '  1 ● default', '❯ 2 ● blue  (now)', '  3 ● orange'])
  expect(reduceKey(d, picking, { key: '9' }, BAND)).toEqual({ kind: 'recolor', groupId: 'g1', color: 'red' })
  expect(reduceKey(d, reduceAs(d, picking, { key: 'down' }), { key: 'return' }, BAND)).toEqual({ kind: 'recolor', groupId: 'g1', color: 'orange' })
  expect(reduceAs(d, picking, { key: 'escape' })).toEqual({ ...picking, groupEdit: undefined })
  // Typing goes nowhere meanwhile.
  for (const key of ['a', 'tab', 'space']) expect(reduceAs(d, picking, { key })).toEqual(picking)
  const done = afterGroupEdit(d, picking, d.groups.map((g) => (g.id === 'g1' ? { ...g, color: 'red' as const } : g)))
  expect([done.state.groupEdit, done.state.menu, done.data.groups[0]?.color]).toEqual([undefined, true, 'red'])
  expect(cursorLine(done.data, done.state)).toBe('❯ ▾ ● Backend  12')
})

test('R-PNL-15, D-45: R on a group takes its new name in the prompt box, filled with the old one; Enter renames, Esc gives the search back', () => {
  const d = data()
  const onWeb = { ...initialState(d), cursor: 'group:g2', menu: true as const }
  const renaming = reduceKey(d, onWeb, { key: 'r' }, BAND)
  expect(renaming).toEqual({ kind: 'state', state: { ...onWeb, groupEdit: { kind: 'rename', groupId: 'g2', name: 'Web', caret: 3, search: '' } }, fill: 'Web' })
  if (renaming.kind !== 'state') throw new Error('no rename')
  expect(lines(d, renaming.state).slice(5)).toEqual(['  Rename «Web»:', '❯ ✎ Web '])
  expect(lines(d, renaming.state)[1]).toBe('Type the new name · Enter rename · Esc cancel')
  for (const key of ['a', 'backspace', 'space']) expect(reduceKey(d, renaming.state, { key }, BAND)).toEqual({ kind: 'pass' })
  const typed = withSearch(d, renaming.state, 'Web y diseño', 12)
  expect(typed.groupEdit).toEqual({ kind: 'rename', groupId: 'g2', name: 'Web y diseño', caret: 12, search: '' })
  expect(typed.search).toBe('')
  expect(reduceKey(d, typed, { key: 'return' }, BAND)).toEqual({ kind: 'rename', groupId: 'g2', name: 'Web y diseño' })
  expect(reduceKey(d, withSearch(d, typed, '  ', 2), { key: 'return' }, BAND)).toEqual({ kind: 'state', state: withSearch(d, typed, '  ', 2) })
  expect(reduceKey(d, typed, { key: 'escape' }, BAND)).toEqual({ kind: 'state', state: { ...typed, groupEdit: undefined }, fill: '' })
})

test('R-PNL-9, D-45: while the prompt box holds a group name, the search field draws no caret (S-9 review)', () => {
  const d = data()
  const caretsInSearch = (state: ListState) =>
    layout(d, state, 20).blocks.filter((b) => b.kind === 'search').flatMap((b) => b.segments).filter((seg) => seg.inverse).length
  const renaming = { ...initialState(d), cursor: 'group:g2', groupEdit: { kind: 'rename' as const, groupId: 'g2', name: 'Web', caret: 3, search: '' } }
  const naming = { ...initialState(d), picker: { sessionIds: ['b1'], cursor: 3, naming: { name: 'Clients', caret: 7, search: '' } } }
  for (const search of ['', 'api']) {
    expect([search, caretsInSearch({ ...renaming, search, caret: search.length })]).toEqual([search, 0])
    expect([search, caretsInSearch({ ...naming, search, caret: search.length })]).toEqual([search, 0])
  }
  // Searching, the field keeps its caret.
  expect(caretsInSearch({ ...initialState(d), search: 'api', caret: 3 })).toBe(1)
})

test('R-PNL-4: Enter on a group header while searching changes nothing, so the groups open before the search stay so (S-9 review)', () => {
  const d = data()
  const searching = { ...withSearch(d, initialState(d), 'a', 1), cursor: 'group:g1' }
  expect(reduceKey(d, searching, { key: 'return' }, BAND)).toEqual({ kind: 'state', state: searching })
  // With the search empty, Enter still opens or closes it.
  const plain = { ...initialState(d), cursor: 'group:g1' }
  const out = reduceKey(d, plain, { key: 'return' }, BAND)
  expect(out.kind === 'state' && out.state.expanded).not.toEqual(plain.expanded)
})

test('R-PNL-4: a band of fewer than 5 rows still gets no more rows than it has, the cursor shown (S-9 review)', () => {
  const d = data()
  for (const maxRows of [1, 2, 3, 4]) {
    for (const state of [initialState(d), withSearch(d, initialState(d), 'a', 1)]) {
      const shown = plainLines(layout(d, state, maxRows).blocks)
      expect([maxRows, state.search, shown.length <= maxRows, shown.some((l) => l.startsWith('❯'))]).toEqual([maxRows, state.search, true, true])
    }
  }
  // Below 5 rows the search shows unframed, on one row; from 5, framed as before.
  expect(plainLines(layout(d, withSearch(d, initialState(d), 'a', 1), 3).blocks).some((l) => l.includes('⌕ a'))).toBe(true)
  expect(plainLines(layout(d, initialState(d), 5).blocks)[1]).toMatch(/^╭/)
})

// --- S-9 review (P4) ------------------------------------------------------------

test('S-9 review: a store refusal that closes the new-group name or a rename gives the prompt box its search back; a refused name stays open', () => {
  const d = data()
  const notice = { tone: 'warning' as const, text: 'busy' }
  const naming = { ...initialState(d), search: 'api', picker: { sessionIds: ['b1'], cursor: 3, naming: { name: 'Clients', caret: 7, search: 'api' } } }
  expect(afterRefusal(naming, false, notice)).toEqual({ state: { ...naming, picker: undefined, groupEdit: undefined, notice }, fill: 'api' })
  expect(afterRefusal(naming, true, notice)).toEqual({ state: { ...naming, notice } })
  const renaming = { ...initialState(d), groupEdit: { kind: 'rename' as const, groupId: 'g2', name: 'Webb', caret: 4, search: '' } }
  expect(afterRefusal(renaming, false, notice)).toEqual({ state: { ...renaming, groupEdit: undefined, picker: undefined, notice }, fill: '' })
  // A picker or a color with no name in the box: nothing to give back.
  const picking = { ...initialState(d), picker: { sessionIds: ['b1'], cursor: 0 } }
  expect(afterRefusal(picking, false, notice)).toEqual({ state: { ...picking, picker: undefined, groupEdit: undefined, notice } })
})

test('S-9 review: the toast after a resume promises the way back only when it was saved', () => {
  const from = SESSIONS[0]
  expect(resumedText('Resumed «X».', from, true)).toBe('Resumed «X». /groups back returns to «Current chat».')
  expect(resumedText('Resumed «X».', undefined, true)).toBe('Resumed «X». /groups back returns to the chat you left.')
  expect(resumedText('Back in «X».', from, false)).toBe('Back in «X». The way back could not be saved (your groups were busy in another chat): /groups back may not return here.')
})

test('S-9 review: a band of 5 rows with a notice and the actions bar stays 5 rows, the cursor’s line still shown', () => {
  const d = data()
  const s = { ...press(d, initialState(d), 'down', 'down'), menu: true as const, notice: { tone: 'info' as const, text: 'A notice' } }
  for (const maxRows of [5, 6, 7]) {
    const out = plainLines(layout(d, s, maxRows).blocks)
    expect([maxRows, out.length <= maxRows]).toEqual([maxRows, true])
    expect(out).toContain('❯ ▎ 3   Backend chat 2 · main · 2h ago')
  }
  // With room, the notice and the bar are both kept.
  const roomy = plainLines(layout(d, s, 12).blocks)
  expect(roomy).toContain('A notice')
  expect(roomy.at(-1)).toBe('┄ Space · M mark  X group  N new group  Space or Esc hide')
  // The picker and the color picker fit too.
  const picking = reduceAs(d, s, { key: 'x' })
  expect(plainLines(layout(d, picking, 5).blocks).length).toBeLessThanOrEqual(5)
  expect(plainLines(layout(d, { ...s, cursor: 'group:g1', groupEdit: { kind: 'color', groupId: 'g1', cursor: 8 } }, 5).blocks)).toContain('❯ 9 ● red')
})

test('S-9 review: with HOME at the root, folders are shown as they are, not as ~', () => {
  expect(shortFolder('/work/api', '/')).toBe('/work/api')
  expect(shortFolder('/work/api', '')).toBe('/work/api')
  expect(shortFolder(`${HOME}/api`, `${HOME}/`)).toBe('~/api')
})

test('S-9 review: /groups back without the chat’s project compares folders, and shows another folder’s command', async ($, on) => {
  const other = SCENARIOS.find((s) => s.expected && s.project === WEB.dir)
  const here = SCENARIOS.find((s) => s.expected && s.project === API.dir)
  if (!other?.expected || !here) throw new Error('no scenarios')
  const store = { config: { version: 1, nextId: 1, groups: [], assignments: {}, back: { sessionId: other.id } } }
  const p = await startPlugin($, on, { tree: fixtureTree(), sessionId: here.id, store, noTranscript: true })
  expect(await p.run('back')).toBe(`«${other.expected.isUntitled ? 'Untitled' : other.expected.title}» is in another folder. To go back to it, run: cd '${WEB.cwd}' && claude --resume ${other.id}`)
  await p.clock.advance(300)
  expect(p.loads).toEqual([])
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

test('R-PNL-6: an action the list starts runs once, even if its key comes again before it ends (S-9 review)', async () => {
  // The kit can't press keys in the open list (F-92), so the guard listKey uses is checked here.
  const actions = oneAtATime()
  let runs = 0
  let release = () => {}
  const slow = () => new Promise<void>((done) => { runs += 1; release = done })
  const first = actions.run(slow)
  expect(actions.isBusy()).toBe(true)
  expect(await actions.run(slow)).toBe(false)
  release()
  expect(await first).toBe(true)
  expect([runs, actions.isBusy()]).toEqual([1, false])
  // Once done, the next one runs; one that throws still frees the guard.
  await expect(actions.run(async () => { throw new Error('refused') })).rejects.toThrow('refused')
  expect(actions.isBusy()).toBe(false)
  expect(await actions.run(async () => { runs += 1 })).toBe(true)
  expect(runs).toBe(2)
})

test('D-45: a taken name while renaming says to choose another, not to pick one above (S-9 review)', () => {
  expect(refusedText('name-taken', 'B', 'create')).toBe('There is already a group called «B»: pick it above, or type another name.')
  expect(refusedText('name-taken', 'B', 'rename')).toBe('There is already a group called «B»: type another name.')
})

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

test('R-PNL-1: with groups saved by a newer version, the list says so above the chats (S-9 review)', async ($, on) => {
  const p = await startPlugin($, on, { tree: fixtureTree(), store: { config: { version: 99, groups: 'a new shape' } } })
  await p.run('')
  const ui = await $.ui.mount(band())
  expect(bandLines(await ui.drawn())).toContain('Your groups were saved by a newer version of Session Groups; update the plugin to see them.')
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
  expect(await p.run('back')).toBe(`«${other.expected.isUntitled ? 'Untitled' : other.expected.title}» is in another folder. To go back to it, run: cd '${WEB.cwd}' && claude --resume ${other.id}`)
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
