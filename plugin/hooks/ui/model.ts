// The /groups list as plain data (SPEC §4.5, R-PNL-2 to R-PNL-5, R-PNL-9 to
// R-PNL-11, R-CLR-1 to R-CLR-3). Pure: what the list holds and where the
// cursor goes, from plain values in to plain values out. list.ts holds the
// state and talks to the engine; draw.tsx turns lines into elements.
//
// The list draws only the rows that fit the band (a window that follows the
// cursor), so the band never scrolls a tree of its own and the tree stays small
// with any number of sessions (R-PERF-1, R-PERF-2).

import type { Assignments, Group, GroupColor, Session } from '../../types'
import { PALETTE } from '../store/config'
import { shownTitle } from '../sessions/title'
import { isFromFolder } from '../sessions/resume'
import { bucketSessions, groupOf, type Bucket } from '../rules/match'

export type MarkerStyle = 'symbols' | 'emoji'

/** What the list is built from: read once when it opens (list.ts). */
export interface ListData {
  /** Newest first (R-PNL-3). */
  sessions: readonly Session[]
  groups: readonly Group[]
  assignments: Assignments
  home: string | undefined
  /** The chat the list was opened in. */
  currentId: string
  /** Its project (Session.project); `undefined` when unknown. */
  currentProject: string | undefined
  /** Where the session stands. */
  currentFolder: string
  /** The chat `/groups back` returns to, if any (R-PNL-11). */
  backId: string | undefined
  /** Milliseconds since the epoch, for relative times. */
  now: number
  markerStyle: MarkerStyle
}

/** A line under the search field, until the next key. */
export interface Notice {
  text: string
  tone: 'info' | 'warning'
}

/** What changes while the list is open. Collapse state is never stored (R-PNL-5, D-37). */
export interface ListState {
  /** Buckets shown open while the search is empty: a group's ID, or UNGROUPED. */
  expanded: ReadonlySet<string>
  /** The prompt box's draft (R-PNL-9). */
  search: string
  /** Where the caret stands in `search`. */
  caret: number
  /** The key of the item under the cursor. */
  cursor: string | undefined
  /** The first body line shown (the window over the list). */
  top: number
  notice: Notice | undefined
  /** Chats marked to move together (D-42), by session ID; kept while the search changes. */
  marked?: ReadonlySet<string>
  /** The group picker, while it is open (task 5, D-41, D-42). */
  picker?: Picker
  /** The actions bar Space opened (D-43): it stays until Esc or Space, or a search starts. */
  menu?: true
  /** A group to delete, waiting for D again or Enter (D-44). */
  confirm?: { groupId: string }
  /** A group's color or name being changed from the list (D-45). */
  groupEdit?: GroupEdit
}

/**
 * Changing a group from its header (D-45): its color, chosen from `/color`'s
 * palette; or its name, typed in the prompt box (which held `search` before).
 */
export type GroupEdit =
  | { kind: 'color'; groupId: string; cursor: number }
  | { kind: 'rename'; groupId: string; name: string; caret: number; search: string }

/** Which actions the bar offers (D-45): a group's on its header, none on Ungrouped's, else the chats'. */
export type BarLevel = { kind: 'chat' } | { kind: 'group'; group: Group } | { kind: 'none' }

export function barLevel(data: ListData, state: ListState): BarLevel {
  const item = cursorItem(buildView(data, state), state)
  if (item?.kind !== 'group') return { kind: 'chat' }

  return item.group ? { kind: 'group', group: item.group } : { kind: 'none' }
}

/** Putting chats in a group by hand from the list (R-RULE-8, D-41, D-42). */
export interface Picker {
  /** The marked chats, or the one under the cursor when none is marked. */
  sessionIds: readonly string[]
  /** Index into pickerOptions(). */
  cursor: number
  /**
   * Typing the name of a new group (D-42): the prompt box holds the name while
   * the picker is open on "+ New group", and `search` is what it held before.
   */
  naming?: { name: string; caret: number; search: string }
  /** Opened straight on the name (Space then N, D-43): Esc closes the picker, not back to its options. */
  direct?: true
}

/**
 * The key that opens the picker on the chat under the cursor (D-41): the owner's
 * choice, `Ctrl+X X`. An unbound Ctrl+X chord reaches `ui.key` spelled whole
 * (F-95); Claude Code also uses this one to close a pane, so if it clashes in
 * the walkthrough, it goes back to `ctrl+x g`.
 */
export const ASSIGN_KEY = 'ctrl+x x'

/** The key that marks or unmarks the chat under the cursor (D-42). `Shift+↑↓` marks as it moves. */
export const MARK_KEY = 'ctrl+x m'

/** The IDs of the chats marked (none when the state has none). */
export function markedOf(state: ListState): ReadonlySet<string> {
  return state.marked ?? NONE
}
const NONE: ReadonlySet<string> = new Set()

/**
 * What the picker offers (D-42): each group; then "back to the rules" when
 * one of the chats is assigned by hand (it leaves its group, R-RULE-8); then
 * "+ New group", named in the prompt box.
 */
export type PickerOption = { kind: 'group'; group: Group } | { kind: 'rules' } | { kind: 'new' }

export function pickerOptions(data: ListData, sessionIds: readonly string[]): PickerOption[] {
  // No chat to put anywhere (Space then N on a header): only the new group.
  if (sessionIds.length === 0) return [{ kind: 'new' }]
  const out: PickerOption[] = data.groups.map((group) => ({ kind: 'group', group }))
  if (sessionIds.some((id) => Object.hasOwn(data.assignments, id))) out.push({ kind: 'rules' })
  out.push({ kind: 'new' })

  return out
}

export const UNGROUPED = 'ungrouped'
export const BACK_KEY = 'back'

export type Item =
  | { kind: 'back'; key: typeof BACK_KEY; sessionId: string; session: Session | undefined }
  | { kind: 'group'; key: string; bucket: string; group: Group | undefined; count: number; isExpanded: boolean }
  | {
      kind: 'chat'
      key: string
      bucket: string
      group: Group | undefined
      session: Session
      /** 1–9, then 0 for the 10th, while the search is empty (R-PNL-4, D-26). */
      number: number | undefined
      isCurrent: boolean
      /** Saved under another project: resumed with a command, not in place (R-PNL-7). */
      isElsewhere: boolean
    }

export type BodyLine = { kind: 'item'; item: Item } | { kind: 'blank'; key: string } | { kind: 'no-match' } | { kind: 'no-groups' }

export interface View {
  /** Every line of the list body, before the window. */
  body: BodyLine[]
  /** The items the cursor can stop on, in order. */
  items: Item[]
}

// --- Building ------------------------------------------------------------------

const groupKey = (bucket: string) => `group:${bucket}`
const chatKey = (id: string) => `chat:${id}`

/** Whether `s` is saved under another project than the current chat (R-PNL-7). */
export function isElsewhere(s: Session, data: ListData): boolean {
  return data.currentProject !== undefined ? s.project !== data.currentProject : !isFromFolder(s, data.currentFolder)
}

/** The search as matched: one line, ignoring case and the spaces around it (R-PNL-9). */
export function searchTerm(search: string): string {
  return search.replace(/\s+/g, ' ').trim().toLowerCase()
}

/** Whether a session matches the search by title, group name, folder or branch (R-PNL-9). */
export function matches(term: string, s: Session, group: Group | undefined): boolean {
  if (term === '') return true

  return [shownTitle(s), group?.name ?? '', s.folder, s.branch ?? ''].some((field) => field.toLowerCase().includes(term))
}

/**
 * Each group with its sessions, computed once per open list: membership
 * can't change while the list is open, and grouping 1,000 sessions costs
 * about 10 ms, a fifth of a key's budget (R-PERF-1, S-8).
 */
const bucketCache = new WeakMap<ListData, Bucket[]>()

function bucketsOf(data: ListData): Bucket[] {
  let buckets = bucketCache.get(data)
  if (!buckets) {
    buckets = bucketSessions(data.sessions, data.groups, data.assignments, data.home)
    bucketCache.set(data, buckets)
  }

  return buckets
}

/** The list's body and its items, for the data and state given. */
export function buildView(data: ListData, state: ListState): View {
  const body: BodyLine[] = []
  const items: Item[] = []
  const push = (item: Item) => {
    body.push({ kind: 'item', item })
    items.push(item)
  }
  const term = searchTerm(state.search)

  // R-PNL-11: the first row goes back, while the search is empty.
  if (term === '' && data.backId !== undefined && data.backId !== data.currentId) {
    const backId = data.backId
    push({ kind: 'back', key: BACK_KEY, sessionId: backId, session: data.sessions.find((s) => s.id === backId) })
  }

  // R-PNL-10: no groups, one line on how to make some.
  if (data.groups.length === 0) {
    body.push({ kind: 'no-groups' })

    return { body, items }
  }

  let shown = 0
  for (const bucket of bucketsOf(data)) {
    const id = bucket.group?.id ?? UNGROUPED
    const sessions = bucket.sessions.filter((s) => matches(term, s, bucket.group))
    // While searching, only groups with a match are listed, open (R-PNL-9).
    if (term !== '' && sessions.length === 0) continue
    const isExpanded = term !== '' || state.expanded.has(id)
    // R-CLR-3: a blank line before each group.
    body.push({ kind: 'blank', key: `blank:${id}` })
    push({ kind: 'group', key: groupKey(id), bucket: id, group: bucket.group, count: sessions.length, isExpanded })
    shown += 1
    if (!isExpanded) continue
    sessions.forEach((session, i) => {
      push({
        kind: 'chat',
        key: chatKey(session.id),
        bucket: id,
        group: bucket.group,
        session,
        number: term === '' && i < 10 ? (i + 1) % 10 : undefined,
        isCurrent: session.id === data.currentId,
        isElsewhere: isElsewhere(session, data),
      })
    })
  }
  if (term !== '' && shown === 0) body.push({ kind: 'no-match' })

  return { body, items }
}

/**
 * The state the list opens in (R-PNL-5, D-27): only the group holding the
 * current chat is open, and the cursor is on that chat.
 */
export function initialState(data: ListData): ListState {
  const current = data.sessions.find((s) => s.id === data.currentId)
  const expanded = new Set<string>()
  if (current) expanded.add(groupOf(current, data.groups, data.assignments, data.home)?.id ?? UNGROUPED)
  const state: ListState = { expanded, search: '', caret: 0, cursor: undefined, top: 0, notice: undefined }
  const view = buildView(data, state)
  const onCurrent = view.items.find((i) => i.key === chatKey(data.currentId))

  return { ...state, cursor: (onCurrent ?? view.items[0])?.key }
}

// --- Moving --------------------------------------------------------------------

function indexOf(view: View, key: string | undefined): number {
  return view.items.findIndex((i) => i.key === key)
}

/** The item under the cursor, or the first one when the cursor's item is gone. */
export function cursorItem(view: View, state: ListState): Item | undefined {
  return view.items[indexOf(view, state.cursor)] ?? view.items[0]
}

/** `↑`/`↓` (and page keys): the cursor moves `by` items, stopping at the ends (R-PNL-4). */
export function moveCursor(view: View, state: ListState, by: number): ListState {
  if (view.items.length === 0) return state
  const at = Math.max(0, indexOf(view, state.cursor))
  const to = Math.min(view.items.length - 1, Math.max(0, at + by))

  return { ...state, cursor: view.items[to]?.key }
}

/** `Tab` (`Shift+Tab` back): the cursor jumps to the next group's header, round to the first (R-PNL-4). */
export function jumpGroup(view: View, state: ListState, direction: 1 | -1): ListState {
  const headers = view.items.filter((i) => i.kind === 'group')
  if (headers.length === 0) return state
  const at = Math.max(0, indexOf(view, state.cursor))
  const ordered = direction === 1 ? headers : [...headers].reverse()
  const next = ordered.find((h) => (direction === 1 ? indexOf(view, h.key) > at : indexOf(view, h.key) < at)) ?? ordered[0]

  return { ...state, cursor: next?.key }
}

function withBucket(state: ListState, bucket: string, isOpen: boolean): ListState {
  const expanded = new Set(state.expanded)
  if (isOpen) expanded.add(bucket)
  else expanded.delete(bucket)

  return { ...state, expanded }
}

/** `←`: closes the cursor's group; from a chat, the cursor goes to its header (R-PNL-4). */
export function collapse(view: View, state: ListState): ListState {
  const item = cursorItem(view, state)
  if (!item || item.kind === 'back') return state

  return { ...withBucket(state, item.bucket, false), cursor: groupKey(item.bucket) }
}

/** `→`: opens the group under the cursor (R-PNL-4). */
export function expand(view: View, state: ListState): ListState {
  const item = cursorItem(view, state)

  return item?.kind === 'group' ? withBucket(state, item.bucket, true) : state
}

/** `Enter` on a header opens or closes its group (R-PNL-4). */
export function toggle(state: ListState, item: Item & { kind: 'group' }): ListState {
  return withBucket(state, item.bucket, !item.isExpanded)
}

/**
 * The chat a digit picks: the n-th of the cursor's group, `0` the 10th
 * (R-PNL-4, D-26). Only in an open group, while the search is empty.
 */
export function pickByNumber(view: View, state: ListState, digit: number): (Item & { kind: 'chat' }) | undefined {
  const item = cursorItem(view, state)
  if (!item || item.kind === 'back') return undefined

  return view.items.find((i): i is Item & { kind: 'chat' } => i.kind === 'chat' && i.bucket === item.bucket && i.number === digit)
}

/** After the search changed: the cursor goes to the first chat that matches, else the first item. */
export function cursorToFirstMatch(view: View, state: ListState): ListState {
  const first = view.items.find((i) => i.kind === 'chat') ?? view.items[0]

  return { ...state, cursor: first?.key, top: 0 }
}

// --- The window ----------------------------------------------------------------

/** The body line index of the cursor's item, or 0. */
function cursorLine(view: View, state: ListState): number {
  const at = view.body.findIndex((l) => l.kind === 'item' && l.item.key === state.cursor)

  return at < 0 ? 0 : at
}

export interface Window {
  /** The first body line shown. */
  top: number
  /** How many body lines are shown. */
  rows: number
  /** Lines hidden above and below. */
  above: number
  below: number
}

/**
 * The window over the body that keeps the cursor in view, moving the least
 * from `state.top`. `rows` is the room the band leaves for the body.
 */
export function windowOver(view: View, state: ListState, rows: number): Window {
  const total = view.body.length
  const room = Math.max(1, rows)
  if (total <= room) return { top: 0, rows: total, above: 0, below: 0 }
  // One line goes to the "more" count.
  const shown = Math.max(1, room - 1)
  let top = Math.min(Math.max(0, state.top), total - shown)
  let line = cursorLine(view, state)
  // A group's blank line comes with its header when scrolling up to it.
  if (line > 0 && view.body[line - 1]?.kind === 'blank') line -= 1
  if (line < top) top = line
  const cursorAt = cursorLine(view, state)
  if (cursorAt >= top + shown) top = cursorAt - shown + 1

  return { top, rows: shown, above: top, below: total - top - shown }
}

// --- Text ----------------------------------------------------------------------

/** "now", "5m ago", "3h ago", "2d ago", "3w ago", "4mo ago", "2y ago" (R-PNL-3). */
export function relativeTime(thenMs: number, nowMs: number): string {
  const s = Math.max(0, Math.floor((nowMs - thenMs) / 1000))
  if (s < 60) return 'now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d}d ago`
  if (d < 30) return `${Math.floor(d / 7)}w ago`
  if (d < 365) return `${Math.floor(d / 30)}mo ago`

  return `${Math.floor(d / 365)}y ago`
}

/** A folder as shown: the home folder as `~`. */
export function shortFolder(folder: string, home: string | undefined): string {
  const h = (home ?? '').replace(/\/+$/, '')
  // No home, or home is the root: every folder would read as ~ (S-9 review).
  if (h === '') return folder
  if (folder === h) return '~'

  return folder.startsWith(`${h}/`) ? `~${folder.slice(h.length)}` : folder
}

// --- Keys and search (pure decisions; list.ts carries them out) -----------------

/** What the band last said that the keys depend on. */
export interface Band {
  maxRows: number
  /** A model turn is running (R-PNL-8). */
  isWorking: boolean
}

/** What a key at the prompt does while the list is open. */
export type KeyOutcome =
  /** Claude Code's editor takes it: it edits the search (R-PNL-9). */
  | { kind: 'pass' }
  /** The list takes it; the state to show. */
  /** `fill`: what the prompt box must hold now (naming a new group swaps it with the search, D-42). */
  | { kind: 'state'; state: ListState; fill?: string }
  /** `Esc`: close and clear the search. */
  | { kind: 'close' }
  /** Resume this chat, or say why not (resumePlan). */
  | { kind: 'resume'; id: string; session: Session | undefined }
  /** Put this chat in a group by hand, or (groupId undefined) hand it back to the rules (R-RULE-8). */
  | { kind: 'assign'; sessionIds: readonly string[]; groupId: string | undefined }
  /** Delete the group, confirmed (D-44). */
  | { kind: 'delete-group'; groupId: string }
  /** Give the group another color, or another name (D-45). */
  | { kind: 'recolor'; groupId: string; color: GroupColor }
  | { kind: 'rename'; groupId: string; name: string }
  /** Make a group called `name` and put these chats in it by hand (D-42). */
  | { kind: 'create'; sessionIds: readonly string[]; name: string }

/** Rows `PageUp`/`PageDown` move: about a window's worth. */
export function pageSize(band: Band): number {
  return Math.max(1, band.maxRows - 7)
}

function activate(state: ListState, item: Item | undefined): KeyOutcome {
  if (!item) return { kind: 'state', state }
  // While searching every group is drawn open, so a toggle would only show once the search is cleared (S-9 review).
  if (item.kind === 'group') return { kind: 'state', state: state.search === '' ? toggle(state, item) : state }
  if (item.kind === 'back') return { kind: 'resume', id: item.sessionId, session: item.session }

  return { kind: 'resume', id: item.session.id, session: item.session }
}

/**
 * What a key does (R-PNL-4, R-PNL-9, D-26): `↑↓` move, `Enter` opens a group
 * or resumes, `←→` fold while the search is empty (else they move the caret),
 * `Tab` jumps to the next group, digits pick in the cursor's group while the
 * search is empty, `Esc` closes. Any other key, and any key with Ctrl or
 * Meta, is Claude Code's: it edits the search.
 */
export function reduceKey(data: ListData, state: ListState, key: { key: string; shift?: true; ctrl?: true; meta?: true }, band: Band): KeyOutcome {
  if (state.picker) return pickerKey(data, state, state.picker, key)
  if (state.groupEdit) return editKey(state, state.groupEdit, key)
  if (state.confirm) return confirmKey(data, state, state.confirm, key, band)
  if (state.menu) return menuKey(data, state, key, band)

  return baseKey(data, state, key, band)
}

/** A key with neither the picker nor the actions bar taking it. */
function baseKey(data: ListData, state: ListState, key: { key: string; shift?: true; ctrl?: true; meta?: true }, band: Band): KeyOutcome {
  const view = buildView(data, state)
  const marked = markedOf(state)
  if (key.key === ASSIGN_KEY) return openPicker(data, state)
  if (key.key === MARK_KEY) return toggleMark(data, state)
  if (key.key === DELETE_KEY) return deleteKey(data, state)
  // Space with nothing searched: the actions menu (D-43). A leading space
  // searches nothing (searchTerm trims it); while searching, Space types.
  if (isSpace(key) && !key.ctrl && !key.meta && state.search === '') return { kind: 'state', state: { ...state, notice: undefined, menu: true } }
  if (key.shift && (key.key === 'up' || key.key === 'down')) {
    // Shift+↑↓ marks the chat it leaves and the one it reaches (D-42).
    const from = cursorItem(view, state)
    const moved = moveCursor(view, state, key.key === 'up' ? -1 : 1)
    const to = cursorItem(view, moved)
    const next = new Set(marked)
    for (const item of [from, to]) if (item?.kind === 'chat') next.add(item.session.id)

    return { kind: 'state', state: { ...moved, notice: undefined, marked: next } }
  }
  if (key.ctrl || key.meta) return { kind: 'pass' }
  const isSearching = state.search !== ''
  const moved = (s: ListState): KeyOutcome => ({ kind: 'state', state: { ...s, notice: undefined } })

  switch (key.key) {
    case 'up':
      return moved(moveCursor(view, state, -1))
    case 'down':
      return moved(moveCursor(view, state, 1))
    case 'pageup':
      return moved(moveCursor(view, state, -pageSize(band)))
    case 'pagedown':
      return moved(moveCursor(view, state, pageSize(band)))
    case 'tab':
      return moved(jumpGroup(view, state, key.shift ? -1 : 1))
    case 'escape':
      // With chats marked, Esc unmarks them first (D-42).
      return marked.size > 0 ? moved({ ...state, marked: undefined }) : { kind: 'close' }
    case 'return': {
      const out = activate(state, cursorItem(view, state))

      return out.kind === 'state' ? moved(out.state) : out
    }
    case 'left':
      return isSearching ? { kind: 'pass' } : moved(collapse(view, state))
    case 'right':
      return isSearching ? { kind: 'pass' } : moved(expand(view, state))
  }
  if (!isSearching && /^[0-9]$/.test(key.key)) {
    const item = pickByNumber(view, state, Number(key.key))

    // No chat has that number here: the digit starts a search (S-9 review).
    return item ? activate(state, item) : { kind: 'pass' }
  }

  return { kind: 'pass' }
}

const isSpace = (key: { key: string }) => key.key === 'space' || key.key === ' '

/** The chats an action is for: the marked ones, else the one under the cursor (D-42). */
function targets(data: ListData, state: ListState): string[] {
  const marked = markedOf(state)
  if (marked.size > 0) return [...marked]
  const item = cursorItem(buildView(data, state), state)

  return item?.kind === 'chat' ? [item.session.id] : []
}

/** Ctrl+X X, or Space then X: the picker for the marked chats, or the one under the cursor. */
function openPicker(data: ListData, state: ListState): KeyOutcome {
  const ids = targets(data, state)
  if (ids.length === 0) return { kind: 'state', state: { ...state, notice: { tone: 'info', text: NO_TARGET_TEXT } } }

  return { kind: 'state', state: { ...state, notice: undefined, picker: { sessionIds: ids, cursor: pickerStart(data, ids) } } }
}

/** Ctrl+X M, or Space then M: marks or unmarks the chat under the cursor. */
function toggleMark(data: ListData, state: ListState): KeyOutcome {
  const item = cursorItem(buildView(data, state), state)
  if (item?.kind !== 'chat') return { kind: 'state', state: { ...state, notice: { tone: 'info', text: 'Only chats can be marked: move to one first.' } } }

  return { kind: 'state', state: { ...state, notice: undefined, marked: toggled(markedOf(state), item.session.id) } }
}

export const NO_TARGET_TEXT = 'Move to a chat, or mark some, first.'

/** The actions menu's letters (D-43): what each does, in the order the menu shows them. */
export const MENU_KEYS = { mark: 'm', group: 'x', create: 'n', color: 'c', rename: 'r', remove: 'd' } as const

/** The bar's letters for chats, and for a group (D-45). */
const CHAT_LETTERS: ReadonlySet<string> = new Set([MENU_KEYS.mark, MENU_KEYS.group, MENU_KEYS.create])
const GROUP_LETTERS: ReadonlySet<string> = new Set([MENU_KEYS.color, MENU_KEYS.rename, MENU_KEYS.remove])
export const CHAT_ONLY_TEXT = 'M, X and N are for chats: move to one. On a group: C color, R rename, D delete.'
export const GROUP_ONLY_TEXT = 'C, R and D are for a group: move to its header.'
export const UNGROUPED_TEXT = 'Ungrouped is not a group: nothing to change here.'

/** D's chord, for when Space types (while searching, D-44): deletes the group whose header the cursor is on. */
export const DELETE_KEY = 'ctrl+x d'

/** What D does where the cursor is (D-44): a group is deleted, chats leave their groups; nothing else. */
/**
 * D, or Ctrl+X D (D-44, D-45): on a group's header it asks first, at the foot
 * of the band; D again or Enter deletes the group. A group's action only:
 * chats leave their groups from X's picker. Chats are never deleted (rule 5).
 */
function deleteKey(data: ListData, state: ListState): KeyOutcome {
  const level = barLevel(data, state)
  if (level.kind === 'group') return { kind: 'state', state: { ...state, notice: undefined, confirm: { groupId: level.group.id } } }

  return { kind: 'state', state: { ...state, notice: { tone: 'info', text: level.kind === 'none' ? UNGROUPED_TEXT : GROUP_ONLY_TEXT } } }
}

/** C or R on a group's header (D-45): its color picker, on the color it has; or its name, in the prompt box. */
function groupEditKey(data: ListData, state: ListState, letter: string): KeyOutcome {
  const level = barLevel(data, state)
  if (level.kind !== 'group') return { kind: 'state', state: { ...state, notice: { tone: 'info', text: level.kind === 'none' ? UNGROUPED_TEXT : GROUP_ONLY_TEXT } } }
  const g = level.group
  if (letter === MENU_KEYS.color) return { kind: 'state', state: { ...state, notice: undefined, groupEdit: { kind: 'color', groupId: g.id, cursor: Math.max(0, PALETTE.indexOf(g.color)) } } }
  const edit: GroupEdit = { kind: 'rename', groupId: g.id, name: g.name, caret: g.name.length, search: state.search }

  return { kind: 'state', state: { ...state, notice: undefined, groupEdit: edit }, fill: g.name }
}

/**
 * A key while a group's color or name is changed (D-45). Color: `↑↓` move,
 * `Enter` or the color's digit (1–9) chooses, `Esc` cancels, nothing else
 * goes anywhere. Name: typing edits it in the prompt box, `Enter` renames,
 * `Esc` cancels and gives the search back.
 */
function editKey(state: ListState, edit: GroupEdit, key: { key: string; ctrl?: true; meta?: true }): KeyOutcome {
  const closed: ListState = { ...state, groupEdit: undefined }
  if (edit.kind === 'rename') {
    switch (key.key) {
      case 'escape':
        return { kind: 'state', state: closed, fill: edit.search }
      case 'return':
        return edit.name.trim() === '' ? { kind: 'state', state } : { kind: 'rename', groupId: edit.groupId, name: edit.name.trim() }
      case 'up':
      case 'down':
      case 'pageup':
      case 'pagedown':
      case 'tab':
        return { kind: 'state', state }
    }

    return { kind: 'pass' }
  }
  const choose = (i: number): KeyOutcome => {
    const color = PALETTE[i]

    return color === undefined ? { kind: 'state', state } : { kind: 'recolor', groupId: edit.groupId, color }
  }
  switch (key.key) {
    case 'escape':
      return { kind: 'state', state: closed }
    case 'up':
    case 'down': {
      const cursor = Math.min(PALETTE.length - 1, Math.max(0, edit.cursor + (key.key === 'up' ? -1 : 1)))

      return { kind: 'state', state: { ...state, groupEdit: { ...edit, cursor } } }
    }
    case 'return':
      return choose(edit.cursor)
  }
  if (!key.ctrl && !key.meta && /^[1-9]$/.test(key.key)) return choose(Number(key.key) - 1)

  return { kind: 'state', state }
}

/** The list once a group's color or name changed (D-45): the new groups, the editor closed, the cursor still on the group. */
export function afterGroupEdit(data: ListData, state: ListState, groups: readonly Group[]): { data: ListData; state: ListState } {
  return { data: { ...data, groups: [...groups] }, state: { ...state, groupEdit: undefined, notice: undefined } }
}

/** A key while a group's delete waits (D-44): D again, Ctrl+X D or Enter deletes; Esc keeps it; any other key keeps it and does its usual thing. */
function confirmKey(data: ListData, state: ListState, confirm: { groupId: string }, key: { key: string; shift?: true; ctrl?: true; meta?: true }, band: Band): KeyOutcome {
  const isD = !key.ctrl && !key.meta && key.key.toLowerCase() === MENU_KEYS.remove
  if (isD || key.key === DELETE_KEY || key.key === 'return') return { kind: 'delete-group', groupId: confirm.groupId }
  const kept: ListState = { ...state, confirm: undefined }
  if (key.key === 'escape') return { kind: 'state', state: kept }

  return reduceKey(data, kept, key, band)
}

/** The list once a group was deleted (D-44): new data, the cursor on the next group, a notice. */
export function afterDelete(data: ListData, state: ListState, groups: readonly Group[], assignments: Readonly<Record<string, string>>, name: string): { data: ListData; state: ListState } {
  const next: ListData = { ...data, groups: [...groups], assignments: { ...assignments } }
  const view = buildView(next, { ...state, confirm: undefined })
  const at = view.items.findIndex((i) => i.key === state.cursor)
  const old = buildView(data, state).items.findIndex((i) => i.key === state.cursor)
  const cursor = at >= 0 ? state.cursor : (view.items[Math.min(Math.max(0, old), view.items.length - 1)]?.key ?? undefined)
  const notice: Notice = { tone: 'info', text: `Deleted ${quote(name)}, its rules and its chats put in it by hand. No chat was deleted.` }

  return { data: next, state: { ...state, confirm: undefined, cursor, notice } }
}

/**
 * A key while the actions bar is shown (D-43). It stays, so its letters can
 * be used one after another: M marks or unmarks, X opens the picker, N names
 * a new group (for the marked chats, the one under the cursor, or none);
 * moving, folding, Enter and the picker keep it. Esc or Space hide it. Any
 * other key does what it always does: a typed character starts a search,
 * and the search hides the bar (withSearch), as Space then types.
 */
function menuKey(data: ListData, state: ListState, key: { key: string; shift?: true; ctrl?: true; meta?: true }, band: Band): KeyOutcome {
  if (key.key === 'escape' || (isSpace(key) && !key.ctrl && !key.meta)) return { kind: 'state', state: { ...state, menu: undefined } }
  const letter = key.ctrl || key.meta ? '' : key.key.toLowerCase()
  // The bar's letters are its own at either level: one of the other level says where it works (D-45).
  if (CHAT_LETTERS.has(letter)) {
    const level = barLevel(data, state)
    if (level.kind !== 'chat') return { kind: 'state', state: { ...state, notice: { tone: 'info', text: level.kind === 'none' ? UNGROUPED_TEXT : CHAT_ONLY_TEXT } } }
    if (letter === MENU_KEYS.mark) return toggleMark(data, state)
    if (letter === MENU_KEYS.group) return openPicker(data, state)
    const ids = targets(data, state)
    const options = pickerOptions(data, ids)
    const naming = { name: '', caret: 0, search: state.search }

    return { kind: 'state', state: { ...state, notice: undefined, picker: { sessionIds: ids, cursor: options.findIndex((o) => o.kind === 'new'), naming, direct: true } }, fill: '' }
  }
  if (GROUP_LETTERS.has(letter)) return letter === MENU_KEYS.remove ? deleteKey(data, state) : groupEditKey(data, state, letter)

  return baseKey(data, state, key, band)
}

function toggled(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids)
  if (!next.delete(id)) next.add(id)

  return next
}

/** Where the picker opens: on the group all the chats share now, else the first. */
function pickerStart(data: ListData, ids: readonly string[]): number {
  const bucketOf = (id: string) => {
    const s = data.sessions.find((x) => x.id === id)

    return s ? groupOf(s, data.groups, data.assignments, data.home)?.id : undefined
  }
  const first = ids[0] === undefined ? undefined : bucketOf(ids[0])
  const shared = first !== undefined && ids.every((id) => bucketOf(id) === first) ? first : undefined

  return Math.max(0, data.groups.findIndex((g) => g.id === shared))
}

/**
 * A key while the picker is open: `↑↓` move, `Enter` or a digit (1–9, the
 * option's place) picks, `Esc` closes it. It takes every other key too, so
 * nothing reaches the search meanwhile. "+ New group" asks for a name in
 * the prompt box: typing edits it, `Enter` makes the group, `Esc` goes back
 * to the options (D-42).
 */
function pickerKey(data: ListData, state: ListState, picker: Picker, key: { key: string; ctrl?: true; meta?: true }): KeyOutcome {
  if (picker.naming) {
    const naming = picker.naming
    switch (key.key) {
      case 'escape':
        return { kind: 'state', state: { ...state, picker: picker.direct ? undefined : { ...picker, naming: undefined } }, fill: naming.search }
      case 'return':
        return naming.name.trim() === '' ? { kind: 'state', state } : { kind: 'create', sessionIds: picker.sessionIds, name: naming.name.trim() }
      case 'up':
      case 'down':
      case 'pageup':
      case 'pagedown':
      case 'tab':
        return { kind: 'state', state }
    }

    // Anything else edits the name in the prompt box; prompt.edit mirrors it.
    return { kind: 'pass' }
  }
  const options = pickerOptions(data, picker.sessionIds)
  const choose = (option: PickerOption | undefined): KeyOutcome => {
    if (!option) return { kind: 'state', state }
    if (option.kind === 'new') {
      const naming = { name: '', caret: 0, search: state.search }

      return { kind: 'state', state: { ...state, picker: { ...picker, cursor: options.indexOf(option), naming } }, fill: '' }
    }

    return { kind: 'assign', sessionIds: picker.sessionIds, groupId: option.kind === 'group' ? option.group.id : undefined }
  }
  switch (key.key) {
    case 'escape':
      return { kind: 'state', state: { ...state, picker: undefined } }
    case 'up':
    case 'down': {
      const by = key.key === 'up' ? -1 : 1
      const cursor = Math.min(options.length - 1, Math.max(0, picker.cursor + by))

      return { kind: 'state', state: { ...state, picker: { ...picker, cursor } } }
    }
    case 'return':
      return choose(options[picker.cursor])
  }
  if (!key.ctrl && !key.meta && /^[1-9]$/.test(key.key)) return choose(options[Number(key.key) - 1])

  return { kind: 'state', state }
}

/**
 * The state once the prompt box holds `text` with the caret at `caret`
 * (R-PNL-9). A changed search puts the cursor on the first match; back to
 * empty, on the current chat when it shows.
 */
export function withSearch(data: ListData, state: ListState, text: string, caret: number): ListState {
  // While a group is renamed, the box holds its new name (D-45).
  if (state.groupEdit?.kind === 'rename') return { ...state, notice: undefined, groupEdit: { ...state.groupEdit, name: text, caret } }
  // While a new group is named, the box holds its name, not the search (D-42).
  if (state.picker?.naming) return { ...state, notice: undefined, picker: { ...state.picker, naming: { ...state.picker.naming, name: text, caret } } }
  if (text === state.search) return { ...state, caret }
  // A search hides the actions bar: Space types while searching (D-43).
  let next: ListState = { ...state, search: text, caret, notice: undefined, menu: text === '' ? state.menu : undefined }
  const view = buildView(data, next)
  next = cursorToFirstMatch(view, next)
  const current = chatKey(data.currentId)
  if (text === '' && view.items.some((i) => i.key === current)) next = { ...next, cursor: current }

  return next
}

export const BUSY_TEXT = 'Claude is still responding: resuming waits until the turn ends. Press Enter again then.'
export const LOAD_FAILED_TEXT = 'Claude Code did not resume that chat now (it waits while Claude responds or a dialog is open). Try again in a moment.'

/** What resuming a chat comes to (R-PNL-6 to R-PNL-8). */
export type ResumePlan =
  /** The chat you are in: the list just closes. */
  | { kind: 'close' }
  /** A line in the list instead: another project's command, or busy. */
  | { kind: 'notice'; notice: Notice }
  /** `$.session.load` it in place. */
  | { kind: 'load'; id: string }

/** The quotes around a title or a group name in notices. */
export const quote = (text: string) => `«${text}»`

/**
 * The list once the store refused a picker's or a rename's change (S-9
 * review): a refused name stays open to fix; any other refusal closes the
 * picker or the editor, and `fill` gives the prompt box its search back when
 * it held a name meanwhile.
 */
export function afterRefusal(state: ListState, keepEditing: boolean, notice: Notice): { state: ListState; fill?: string } {
  if (keepEditing) return { state: { ...state, notice } }
  const search = state.groupEdit?.kind === 'rename' ? state.groupEdit.search : state.picker?.naming?.search
  const closed: ListState = { ...state, picker: undefined, groupEdit: undefined, notice }

  return search === undefined ? { state: closed } : { state: closed, fill: search }
}

/**
 * The toast after a resume or a /groups back: where back leads now, or that
 * the way back couldn't be saved (another chat held the store), never a
 * promise it won't keep (S-9 review).
 */
export function resumedText(done: string, from: Session | undefined, isBackSaved: boolean): string {
  if (!isBackSaved) return `${done} The way back could not be saved (your groups were busy in another chat): /groups back may not return here.`

  return `${done} /groups back returns to ${from ? quote(shownTitle(from)) : 'the chat you left'}.`
}

export function resumePlan(data: ListData, id: string, session: Session | undefined, band: Band, command: (s: Session) => string): ResumePlan {
  if (id === data.currentId) return { kind: 'close' }
  // R-PNL-7: $.session.load refuses another project's chat (F-64).
  if (session && isElsewhere(session, data)) return { kind: 'notice', notice: { tone: 'info', text: `${quote(shownTitle(session))} is in another folder. To resume it, ${command(session)}` } }
  // R-PNL-8: never a silent failure while Claude responds.
  if (band.isWorking) return { kind: 'notice', notice: { tone: 'warning', text: BUSY_TEXT } }

  return { kind: 'load', id }
}

/**
 * The list once chats were put in a group by hand (or handed back to the
 * rules): new data, so the groups are worked out again; the picker closed
 * and the marks cleared; each chat's group open; the cursor where it was,
 * or on the chat when one was moved alone.
 */
export function afterAssign(data: ListData, state: ListState, sessionIds: readonly string[], groupId: string | undefined): { data: ListData; state: ListState } {
  const assignments: Record<string, string> = { ...data.assignments }
  for (const id of sessionIds) {
    if (groupId === undefined) delete assignments[id]
    else assignments[id] = groupId
  }
  const next: ListData = { ...data, assignments }
  const expanded = new Set(state.expanded)
  for (const id of sessionIds) {
    const session = next.sessions.find((s) => s.id === id)
    if (session) expanded.add(groupOf(session, next.groups, assignments, next.home)?.id ?? UNGROUPED)
  }
  const only = sessionIds.length === 1 ? sessionIds[0] : undefined

  return { data: next, state: { ...state, picker: undefined, marked: undefined, expanded, cursor: only !== undefined ? chatKey(only) : state.cursor, notice: undefined } }
}
