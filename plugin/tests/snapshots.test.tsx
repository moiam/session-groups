// S-7: approved output (P4 task 7, HARNESS §3). Each state of the /groups
// list the brief names is drawn through the plugin's own drawing code
// (hooks/ui/lines.ts and draw.tsx) in a mounted band, and its rows compared
// with tests/snapshots/list.ts: plain (what the person reads) and styled
// (each run's color and weight). The owner reviews and approves each snapshot;
// its `approved` field says who and when.
//
// A change in what the list draws fails here. If the change is meant, update
// the snapshot with the new lines AND set its `approved` back to 'pending',
// so the owner looks at it again before the phase gate.

import { expect, test } from 'claude-code/testing'

import { drawBlocks } from '../hooks/ui/draw'
import { layout } from '../hooks/ui/lines'
import { ASSIGN_KEY, initialState, MARK_KEY, UNGROUPED, reduceKey, resumePlan, withSearch, type ListData, type ListState } from '../hooks/ui/model'
import { resumeInstruction } from '../hooks/sessions/resume'
import { band, bandLines } from './fixtures/band'
import { chat, data } from './fixtures/list-data'
import { HOME } from './fixtures/plugin'
import { SNAPSHOTS } from './snapshots/list'

const BAND = { maxRows: 30, isWorking: false }

function reduceAs(d: ListData, s: ListState, key: string): ListState {
  const out = reduceKey(d, s, { key }, BAND)

  return out.kind === 'state' ? out.state : s
}

function press(d: ListData, s: ListState, ...keys: string[]): ListState {
  let state = s
  for (const key of keys) {
    const out = reduceKey(d, state, key.startsWith('shift+') ? { key: key.slice('shift+'.length), shift: true } : { key }, BAND)
    if (out.kind === 'state') state = out.state
  }

  return state
}

/** Every state the brief names (task 7), and a few more the owner should see. */
function scenarios(): Array<{ name: string; data: ListData; state: ListState; maxRows: number }> {
  const d = data()
  const opened = initialState(d)
  const back = data({ backId: 'b3' })
  const elsewhere = data({ currentId: 'u1' })
  const onWeb = press(elsewhere, initialState(elsewhere), 'up', 'up', 'up', 'right', 'down')
  const w1 = elsewhere.sessions.find((x) => x.id === 'w1')
  const plan = resumePlan(elsewhere, 'w1', w1, BAND, resumeInstruction)
  const emoji = data({ markerStyle: 'emoji' })
  const plain = data({ sessions: [...d.sessions, chat('u3', 'u3000000', 0.5, { branch: undefined, isUntitled: true }), chat('u4', 'Outside git', 3, { branch: undefined })].sort((x, y) => y.lastActiveMs - x.lastActiveMs) })
  const pick = reduceKey(d, press(d, opened, 'down'), { key: ASSIGN_KEY }, BAND)
  const marked = press(d, reduceAs(d, press(d, opened, 'down'), MARK_KEY), 'down', 'down', 'shift+down')
  const multi = reduceKey(d, marked, { key: ASSIGN_KEY }, BAND)
  const naming = multi.kind === 'state' ? reduceKey(d, multi.state, { key: '4' }, BAND) : multi
  const named = naming.kind === 'state' ? withSearch(d, naming.state, 'Clientes', 3) : opened

  return [
    { name: 'opened: the current chat’s group open, the rest closed', data: d, state: opened, maxRows: 30 },
    { name: 'all closed', data: d, state: press(d, opened, 'left'), maxRows: 30 },
    { name: 'another folder’s chats (↗)', data: elsewhere, state: onWeb, maxRows: 30 },
    { name: 'Enter on another folder’s chat shows its command', data: elsewhere, state: plan.kind === 'notice' ? { ...onWeb, notice: plan.notice } : onWeb, maxRows: 30 },
    { name: 'back row', data: back, state: press(back, initialState(back), 'up', 'up'), maxRows: 30 },
    { name: 'search', data: d, state: withSearch(d, opened, 'page', 4), maxRows: 30 },
    { name: 'search with no results', data: d, state: withSearch(d, opened, 'zebra', 5), maxRows: 30 },
    { name: 'no groups yet', data: data({ groups: [] }), state: initialState(data({ groups: [] })), maxRows: 30 },
    { name: 'a short band scrolls with the cursor', data: d, state: press(d, opened, 'down', 'down', 'down', 'down', 'down', 'down', 'down'), maxRows: 12 },
    { name: 'group picker (Ctrl+X X, D-41)', data: d, state: pick.kind === 'state' ? pick.state : opened, maxRows: 30 },
    { name: 'untitled chats and chats outside git (no branch)', data: plain, state: { ...initialState(plain), expanded: new Set([UNGROUPED]), cursor: 'chat:u3' }, maxRows: 30 },
    { name: 'chats marked (Ctrl+X M, Shift+↑↓, D-42)', data: d, state: marked, maxRows: 30 },
    { name: 'group picker for marked chats (D-42)', data: d, state: multi.kind === 'state' ? multi.state : opened, maxRows: 30 },
    { name: 'naming a new group (D-42)', data: d, state: named, maxRows: 30 },
    { name: 'actions bar (Space, D-43), two chats marked', data: d, state: reduceAs(d, reduceAs(d, press(d, reduceAs(d, reduceAs(d, press(d, opened, 'down'), 'space'), 'm'), 'down'), 'm'), 'down'), maxRows: 30 },
    { name: 'deleting a group asks first (D, D-44)', data: d, state: { ...opened, cursor: 'group:g3', confirm: { groupId: 'g3' } }, maxRows: 30 },
    { name: 'actions bar on a group (Space, D-45)', data: d, state: { ...opened, cursor: 'group:g1', menu: true }, maxRows: 30 },
    { name: 'a group’s color (C, D-45)', data: d, state: { ...opened, cursor: 'group:g1', menu: true, groupEdit: { kind: 'color', groupId: 'g1', cursor: 1 } }, maxRows: 30 },
    { name: 'renaming a group (R, D-45)', data: d, state: { ...opened, cursor: 'group:g2', menu: true, groupEdit: { kind: 'rename', groupId: 'g2', name: 'Web y diseño', caret: 12, search: '' } }, maxRows: 30 },
    { name: 'marker_style emoji', data: emoji, state: initialState(emoji), maxRows: 30 },
  ]
}

test('S-7: every state of the list matches its approved snapshot', async ($, on) => {
  let current: { data: ListData; state: ListState; maxRows: number } | undefined
  on('ui.render', { component: 'AbovePrompt' }, ($h, e, next) => {
    if (!current || e.surface !== 'terminal') return next(e)
    const { blocks } = layout(current.data, current.state, current.maxRows)

    return drawBlocks($h.ui.resolve(e), blocks)
  })

  const drawn: Record<string, { plain: string[]; styled: string[] }> = {}
  for (const s of scenarios()) {
    current = s
    const ui = await $.ui.mount(band(s.maxRows))
    const tree = await ui.drawn()
    // The synthetic home folder is stored as <HOME>: a literal one looks like a private path to S-4.
    const home = (lines: string[]) => lines.map((l) => l.split(HOME).join('<HOME>'))
    drawn[s.name] = { plain: home(bandLines(tree)), styled: home(bandLines(tree, true)) }
    await ui.unmount()
  }

  const names = scenarios().map((s) => s.name)
  // A missing snapshot shows what was drawn, to review and add.
  expect(names.filter((n) => !(n in SNAPSHOTS)).map((n) => [n, drawn[n]])).toEqual([])
  for (const n of names) expect([n, drawn[n]?.plain]).toEqual([n, SNAPSHOTS[n]?.plain])
  for (const n of names) expect([n, drawn[n]?.styled]).toEqual([n, SNAPSHOTS[n]?.styled])
  // A snapshot no state draws any more is dropped, not left to look approved.
  expect(Object.keys(SNAPSHOTS).filter((n) => !names.includes(n))).toEqual([])
})

test('S-7: every snapshot says who approved it, or that it awaits the owner', () => {
  for (const [name, s] of Object.entries(SNAPSHOTS)) expect([name, /^(pending|owner \d{4}-\d{2}-\d{2})$/.test(s.approved)]).toEqual([name, true])
})
