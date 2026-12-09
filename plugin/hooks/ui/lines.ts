// What the band shows, line by line, as styled text (R-PNL-2, R-PNL-3,
// R-PNL-9 to R-PNL-11, R-CLR-1 to R-CLR-3, R-SET-1). Pure: draw.tsx turns
// these into elements, and the approved snapshots (S-7) are made from them.
//
// The band takes at most `maxRows` rows: the list body gets what the header
// lines leave, through the window in model.ts.

import type { GroupColor } from '../../types'
import { shownTitle } from '../sessions/title'
import { PALETTE } from '../store/config'
import { barLevel, buildView, cursorItem, markedOf, MENU_KEYS, pickerOptions, type GroupEdit, quote, relativeTime, shortFolder, windowOver, type BodyLine, type Item, type ListData, type ListState, type Picker, type View } from './model'

/** One run of text in one style. */
export interface Segment {
  text: string
  /** A theme key (follows the person's theme, F-61) or a terminal color name. */
  color?: string
  bold?: true
  dim?: true
  inverse?: true
}

export type Block =
  | { kind: 'line'; key: string; segments: Segment[] }
  /** The framed search field (R-PNL-9, D-28): a bordered box, three rows. */
  | { kind: 'search'; key: 'search'; segments: Segment[] }

/** Rows the framed search field takes: its text and the border above and below. */
export const SEARCH_ROWS = 3

/**
 * How each group color is drawn on the terminal (R-CLR-1, R-CLR-2, D-31, D-38).
 * Terminal color names follow the terminal's theme; orange is Claude's own
 * theme key `claude` (F-61); `default` is the theme key `subtle`, so it
 * stays soft (D-38). Pink and purple have no terminal name of their own:
 * bright magenta and magenta (to confirm in the owner walkthrough, P4 task 9).
 */
export const TERMINAL_COLOR: Readonly<Record<GroupColor, string>> = {
  default: 'subtle',
  blue: 'blue',
  orange: 'claude',
  green: 'green',
  pink: 'magentaBright',
  cyan: 'cyan',
  yellow: 'yellow',
  purple: 'magenta',
  red: 'red',
}

/**
 * Markers with `marker_style: emoji` (R-SET-1). Emoji has no pink or cyan
 * circle, so those two are hearts; `default` is a white circle.
 */
export const EMOJI_MARKER: Readonly<Record<GroupColor, string>> = {
  default: '⚪',
  blue: '🔵',
  orange: '🟠',
  green: '🟢',
  pink: '🩷',
  cyan: '🩵',
  yellow: '🟡',
  purple: '🟣',
  red: '🔴',
}

/** The color of the cursor and of the row under it, as Claude Code's own menus draw a pick. */
export const CURSOR_COLOR = 'suggestion'
/** The search text, in the band and in the prompt box (R-PNL-9). */
export const SEARCH_COLOR = 'claude'

const CURSOR = '❯ '
const NO_CURSOR = '  '

function cursorSegment(isOn: boolean): Segment {
  return isOn ? { text: CURSOR, color: CURSOR_COLOR, bold: true } : { text: NO_CURSOR }
}

/** The marker of a group (R-CLR-2): a `●` in its color, or its emoji; Ungrouped has none. */
function marker(color: GroupColor | undefined, data: ListData): Segment {
  if (color === undefined) return { text: '  ' }
  if (data.markerStyle === 'emoji') return { text: `${EMOJI_MARKER[color]} ` }

  return { text: '● ', color: TERMINAL_COLOR[color] }
}

/** The name of a group: bold in its color; `default` in the text color; Ungrouped dim (R-CLR-1, R-CLR-3, D-38). */
function groupName(item: Item & { kind: 'group' }): Segment {
  const group = item.group
  if (!group) return { text: 'Ungrouped', dim: true }
  if (group.color === 'default') return { text: group.name, bold: true }

  return { text: group.name, bold: true, color: TERMINAL_COLOR[group.color] }
}

function itemLine(item: Item, isCursor: boolean, data: ListData, state: ListState): Segment[] {
  const pick = isCursor ? { color: CURSOR_COLOR } : {}
  switch (item.kind) {
    case 'back': {
      const out: Segment[] = [cursorSegment(isCursor), { text: '↩ Back to the previous session', ...pick }]
      if (item.session) out.push({ text: ` · ${shownTitle(item.session)}`, dim: true })

      return out
    }
    case 'group':
      return [
        cursorSegment(isCursor),
        { text: item.isExpanded ? '▾ ' : '▸ ', dim: true },
        marker(item.group?.color, data),
        groupName(item),
        { text: `  ${item.count}`, dim: true },
      ]
    case 'chat': {
      const s = item.session
      const color = item.group?.color
      const out: Segment[] = [
        cursorSegment(isCursor),
        // R-CLR-3: a bar in the group's color starts each chat row; Ungrouped has none.
        color === undefined ? { text: '  ' } : { text: '▎ ', color: TERMINAL_COLOR[color] },
        { text: item.number === undefined ? '  ' : `${item.number} `, dim: true },
        item.isCurrent ? { text: '◆ ', color: SEARCH_COLOR } : item.isElsewhere ? { text: '↗ ', dim: true } : { text: '  ' },
      ]
      // A marked chat (D-42): a check before its title, both in the search color.
      if (markedOf(state).has(s.id)) out.push({ text: '✓ ', color: SEARCH_COLOR, bold: true })
      out.push(s.isUntitled ? { text: shownTitle(s), dim: true, ...pick } : { text: s.title, ...pick })
      if (s.branch !== undefined) out.push({ text: ` · ${s.branch}`, dim: true })
      out.push({ text: ` · ${relativeTime(s.lastActiveMs, data.now)}`, dim: true })

      return out
    }
  }
}

function bodyLine(line: BodyLine, view: View, state: ListState, data: ListData): Block {
  switch (line.kind) {
    case 'item':
      return { kind: 'line', key: line.item.key, segments: itemLine(line.item, cursorItem(view, state)?.key === line.item.key, data, state) }
    case 'blank':
      return { kind: 'line', key: line.key, segments: [{ text: ' ' }] }
    case 'no-match':
      return { kind: 'line', key: 'no-match', segments: [{ text: `  No chat matches “${state.search.replace(/\s+/g, ' ').trim()}”.`, dim: true }] }
    case 'no-groups':
      return {
        kind: 'line',
        key: 'no-groups',
        segments: [{ text: '  No groups yet. /groups new <name> makes one; /groups rule <group> folder|branch|name <pattern> fills it; /groups add <group> puts this chat in it.' }],
      }
  }
}

/** The search field's text with its caret (R-PNL-9, D-28). */
function searchSegments(state: ListState): Segment[] {
  // While a group is named or renamed, the box holds the name: the search shows without its caret (S-9 review).
  const isBoxElsewhere = state.picker?.naming !== undefined || state.groupEdit?.kind === 'rename'
  if (state.search === '') return [{ text: '⌕ ', dim: true }, isBoxElsewhere ? { text: ' ' } : { text: ' ', inverse: true }, { text: ' Type to search titles, groups, folders and branches', dim: true }]
  if (isBoxElsewhere) return [{ text: '⌕ ', dim: true }, { text: state.search.replace(/[\r\n\t]/g, ' '), color: SEARCH_COLOR, bold: true }]

  return [{ text: '⌕ ', dim: true }, ...fieldSegments(state.search, state.caret, { color: SEARCH_COLOR, bold: true })]
}

function hint(state: ListState): string {
  const count = state.picker?.sessionIds.length
  const them = count === 1 ? 'it' : 'them'
  if (state.picker?.naming) return count === 0 ? 'Type its name · Enter make it · Esc cancel' : `Type its name · Enter make it and put ${them} there · Esc ${state.picker.direct ? 'cancel' : 'back'}`
  if (state.picker) return `↑↓ move · Enter or 1–9 put ${them} there · Esc cancel`
  const marked = markedOf(state).size
  if (state.groupEdit) return state.groupEdit.kind === 'color' ? '↑↓ move · Enter or 1–9 choose · Esc cancel' : 'Type the new name · Enter rename · Esc cancel'
  if (state.confirm) return 'D again or Enter delete the group · Esc keep it · any other key keeps it too'
  // The actions bar names its own keys; Esc hides it first (D-43).
  if (state.menu) return marked > 0 ? `${marked} marked · ↑↓ move · Shift+↑↓ mark · Esc hide actions` : '↑↓ move · Enter open/resume · ←→ fold · Tab next group · 1–9 pick · type to search · Esc hide actions'
  if (state.search === '') {
    return marked > 0
      ? `${marked} marked · Space actions · Shift+↑↓ mark · Esc unmark`
      : '↑↓ move · Enter open/resume · ←→ fold · Tab next group · 1–9 pick · Space actions · type to search · Esc close'
  }

  // While searching, Space types: the Ctrl+X chords do the same (D-41, D-42).
  return marked > 0
    ? `${marked} marked · Ctrl+X M or Shift+↑↓ mark · Ctrl+X X group · Esc unmark`
    : '↑↓ move · Enter resume · ←→ caret · Ctrl+X M mark · Ctrl+X X group · Ctrl+X D delete group · Esc close and clear'
}

/**
 * The actions bar (D-43), at the foot of the band like Claude Code's
 * "press again" notices, shown until hidden: each letter in the search color,
 * then what it does.
 */
function menuLine(data: ListData, state: ListState): Block {
  const item = cursorItem(buildView(data, state), state)
  const marked = markedOf(state).size
  const isMarked = item?.kind === 'chat' && markedOf(state).has(item.session.id)
  const key = (k: string): Segment => ({ text: k.toUpperCase(), color: SEARCH_COLOR, bold: true })
  const segments: Segment[] = [{ text: '┄ Space · ', dim: true }]
  // Chats' actions on a chat, a group's on its header, none on Ungrouped's (D-45).
  const level = barLevel(data, state)
  if (level.kind === 'chat') {
    segments.push(key(MENU_KEYS.mark), { text: isMarked ? ' unmark  ' : ' mark  ' })
    segments.push(key(MENU_KEYS.group), { text: marked > 1 ? ` group ${marked} chats  ` : ' group  ' })
    segments.push(key(MENU_KEYS.create), { text: ' new group  ' })
  } else if (level.kind === 'group') {
    segments.push(key(MENU_KEYS.color), { text: ' color  ' }, key(MENU_KEYS.rename), { text: ' rename  ' }, key(MENU_KEYS.remove), { text: ' delete group  ' })
  }
  segments.push({ text: 'Space', color: SEARCH_COLOR, bold: true }, { text: ' or ', dim: true }, { text: 'Esc', color: SEARCH_COLOR, bold: true }, { text: ' hide', dim: true })

  return { kind: 'line', key: 'menu', segments }
}

/**
 * The question before a group is deleted (D-44), at the foot of the band like
 * Claude Code's "press again" notices.
 */
function confirmLine(data: ListData, groupId: string): Block {
  const group = data.groups.find((g) => g.id === groupId)
  const byHand = Object.values(data.assignments).filter((id) => id === groupId).length
  const rules = group?.rules.length ?? 0
  const what = [
    rules === 0 ? '' : rules === 1 ? 'Its rule goes with it.' : `Its ${rules} rules go with it.`,
    byHand === 0 ? '' : byHand === 1 ? '1 chat put in it by hand goes back to its rules.' : `${byHand} chats put in it by hand go back to their rules.`,
    'No chat is deleted.',
  ].filter((t) => t !== '').join(' ')
  const strong = { color: 'warning', bold: true } as const

  return {
    kind: 'line',
    key: 'confirm',
    segments: [
      { text: `┄ Delete group ${quote(group?.name ?? '')}? `, ...strong },
      { text: `${what} `, dim: true },
      { text: 'D', ...strong },
      { text: ' again or ', dim: true },
      { text: 'Enter', ...strong },
      { text: ' delete · ', dim: true },
      { text: 'Esc', color: SEARCH_COLOR, bold: true },
      { text: ' keep', dim: true },
    ],
  }
}

/** A group's color picker or its new name, in place of the list body (D-45). */
function groupEditBlocks(data: ListData, edit: GroupEdit): Block[] {
  const g = data.groups.find((x) => x.id === edit.groupId)
  const name = quote(g?.name ?? '')
  if (edit.kind === 'rename') {
    return [
      { kind: 'line', key: 'edit-title', segments: [{ text: `  Rename ${name}:`, bold: true }] },
      { kind: 'line', key: 'edit-name', segments: [cursorSegment(true), { text: '✎ ', dim: true }, ...(edit.name === '' ? ([{ text: ' ', inverse: true }, { text: ' type its new name', dim: true }] as Segment[]) : fieldSegments(edit.name, edit.caret, { color: SEARCH_COLOR, bold: true }))] },
    ]
  }
  const blocks: Block[] = [{ kind: 'line', key: 'edit-title', segments: [{ text: `  Color for ${name}:`, bold: true }] }]
  PALETTE.forEach((color, i) => {
    const isOn = i === edit.cursor
    const segments: Segment[] = [cursorSegment(isOn), { text: `${i + 1} `, dim: true }, marker(color, data), { text: color, ...(isOn ? { bold: true as const } : {}), ...(color === 'default' ? {} : { color: TERMINAL_COLOR[color] }) }]
    if (g?.color === color) segments.push({ text: '  (now)', dim: true })
    blocks.push({ kind: 'line', key: `color:${color}`, segments })
  })

  return blocks
}

/** A one-line text field with its caret, as the search field draws it (D-28). */
function fieldSegments(raw: string, caretAt: number, style: Omit<Segment, 'text'>): Segment[] {
  // One line: a line break shows as a space.
  const text = raw.replace(/[\r\n\t]/g, ' ')
  const caret = Math.min(Math.max(0, caretAt), text.length)
  const out: Segment[] = []
  if (caret > 0) out.push({ text: text.slice(0, caret), ...style })
  // The caret sits on a whole character (a surrogate pair stays together).
  const at = text.codePointAt(caret)
  const under = at === undefined ? ' ' : String.fromCodePoint(at)
  out.push({ text: under, ...style, inverse: true })
  const rest = text.slice(caret + (at === undefined ? 0 : under.length))
  if (rest !== '') out.push({ text: rest, ...style })

  return out
}

/** The group picker, in place of the list body (task 5, D-41, D-42). */
function pickerBlocks(data: ListData, picker: Picker): Block[] {
  const ids = picker.sessionIds
  const only = ids.length === 1 ? data.sessions.find((s) => s.id === ids[0]) : undefined
  const what = ids.length === 1 ? quote(only ? shownTitle(only) : (ids[0] ?? '').slice(0, 8)) : `${ids.length} chats`
  const assigned = ids.length === 1 && ids[0] !== undefined ? data.assignments[ids[0]] : undefined
  const title = ids.length === 0 ? '  Make a new group:' : `  Put ${what} in a group, by hand:`
  const blocks: Block[] = [{ kind: 'line', key: 'picker-title', segments: [{ text: title, bold: true }] }]
  pickerOptions(data, ids).forEach((option, i) => {
    const isOn = i === picker.cursor
    const pick = isOn ? { color: CURSOR_COLOR } : {}
    const number: Segment = { text: i < 9 ? `${i + 1} ` : '  ', dim: true }
    switch (option.kind) {
      case 'rules':
        blocks.push({ kind: 'line', key: 'picker:rules', segments: [cursorSegment(isOn), number, { text: ids.length === 1 ? '↩ Out of its group, back to its rules' : '↩ Out of their groups, back to their rules', ...pick }] })

        return
      case 'new': {
        const segments: Segment[] = [cursorSegment(isOn), number, { text: '+ New group', ...pick }]
        if (picker.naming) {
          segments.push({ text: ': ', dim: true })
          if (picker.naming.name === '') segments.push({ text: ' ', inverse: true }, { text: ' type its name', dim: true })
          else segments.push(...fieldSegments(picker.naming.name, picker.naming.caret, { color: SEARCH_COLOR, bold: true }))
        } else segments.push({ text: '…', ...pick })
        blocks.push({ kind: 'line', key: 'picker:new', segments })

        return
      }
      case 'group': {
        const g = option.group
        const segments: Segment[] = [cursorSegment(isOn), number, marker(g.color, data), { text: g.name, bold: true, ...(isOn ? pick : g.color === 'default' ? {} : { color: TERMINAL_COLOR[g.color] }) }]
        if (assigned === g.id) segments.push({ text: '  (now, by hand)', dim: true })
        blocks.push({ kind: 'line', key: `picker:${g.id}`, segments })
      }
    }
  })

  return blocks
}

export interface Layout {
  blocks: Block[]
  /** The state with the window moved to keep the cursor in view. */
  state: ListState
}

/**
 * Everything the band shows, in at most `maxRows` rows: where you are
 * (R-PNL-2), the keys, the search field, a notice, then the list body.
 */
export function layout(data: ListData, state: ListState, maxRows: number): Layout {
  const view = buildView(data, state)
  const blocks: Block[] = []
  const current = data.sessions.find((s) => s.id === data.currentId)
  // A band under 5 rows can't hold the header and the framed search with a body row:
  // it drops the header and the hint and draws the search unframed, on one row (S-9 review).
  const isShort = maxRows < 1 + SEARCH_ROWS + 1
  let room = maxRows
  if (!isShort) {
    blocks.push({
      kind: 'line',
      key: 'where',
      segments: [
        { text: 'Session Groups', bold: true },
        { text: ` · ${shortFolder(data.currentFolder, data.home)} · `, dim: true },
        { text: '◆ ', color: SEARCH_COLOR },
        { text: current ? shownTitle(current) : 'this chat' },
      ],
    })
    room -= 1
  }
  // The key hint is the first to go in a short band.
  if (!isShort && room - SEARCH_ROWS - 1 >= 3) {
    blocks.push({ kind: 'line', key: 'hint', segments: [{ text: hint(state), dim: true }] })
    room -= 1
  }
  if (!isShort) {
    blocks.push({ kind: 'search', key: 'search', segments: searchSegments(state) })
    room -= SEARCH_ROWS
  } else if (room >= 2) {
    blocks.push({ kind: 'line', key: 'search', segments: searchSegments(state) })
    room -= 1
  }
  // The actions bar, or a delete's question, takes the band's last row (D-43, D-44).
  let menu = state.confirm ? confirmLine(data, state.confirm.groupId) : state.menu ? menuLine(data, state) : undefined
  // The body keeps a row: in a short band the notice goes first, then the bar (S-9 review).
  let notice = state.notice
  if (notice && room - 1 - (menu ? 1 : 0) < 1) notice = undefined
  if (menu && room - 1 < 1) menu = undefined
  if (notice) {
    blocks.push({ kind: 'line', key: 'notice', segments: [{ text: notice.text, ...(notice.tone === 'warning' ? { color: 'warning' } : {}) }] })
    room -= 1
  }
  if (menu) room -= 1
  room = Math.max(1, room)

  if (state.groupEdit) {
    // Like the picker: its title, then the lines that fit, the cursor's among them.
    const [title, ...rows] = groupEditBlocks(data, state.groupEdit)
    const at = state.groupEdit.kind === 'color' ? state.groupEdit.cursor : 0
    // In a one-row room the title gives way to the line being edited.
    const fit = room > 1 ? room - 1 : 1
    const first = Math.min(Math.max(0, at - fit + 1), Math.max(0, rows.length - fit))
    if (title && room > 1) blocks.push(title)
    blocks.push(...rows.slice(first, first + fit))

    return { blocks, state }
  }
  if (state.picker) {
    // The picker stands in for the list body: its title, then the options
    // that fit, the one under the cursor always among them.
    const [title, ...options] = pickerBlocks(data, state.picker)
    const fit = room > 1 ? room - 1 : 1
    const first = Math.min(Math.max(0, state.picker.cursor - fit + 1), Math.max(0, options.length - fit))
    if (title && room > 1) blocks.push(title)
    blocks.push(...options.slice(first, first + fit))

    return { blocks, state }
  }
  const win = windowOver(view, state, room)
  for (const line of view.body.slice(win.top, win.top + win.rows)) blocks.push(bodyLine(line, view, state, data))
  // One row only: the cursor's line, without the "more" count.
  if ((win.above > 0 || win.below > 0) && room > 1) {
    const parts = [win.above > 0 ? `↑ ${win.above} more` : '', win.below > 0 ? `↓ ${win.below} more` : ''].filter((p) => p !== '')
    blocks.push({ kind: 'line', key: 'more', segments: [{ text: `  ${parts.join(' · ')}`, dim: true }] })
  }
  if (menu) blocks.push(menu)

  return { blocks, state: { ...state, top: win.top } }
}

/** The blocks as plain text, one row per line, the search field in its frame: for snapshots and checks. */
export function plainLines(blocks: readonly Block[]): string[] {
  const out: string[] = []
  for (const b of blocks) {
    const text = b.segments.map((s) => s.text).join('')
    if (b.kind === 'search') out.push('╭─', `│ ${text}`, '╰─')
    else out.push(text)
  }

  return out
}
