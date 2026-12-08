// What the band shows, line by line, as styled text (R-PNL-2, R-PNL-3,
// R-PNL-9 to R-PNL-11, R-CLR-1 to R-CLR-3, R-SET-1). Pure: draw.tsx turns
// these into elements, and the approved snapshots (S-7) are made from them.
//
// The band takes at most `maxRows` rows: the list body gets what the header
// lines leave, through the window in model.ts.

import type { GroupColor } from '../../types'
import { shownTitle } from '../sessions/title'
import { buildView, cursorItem, pickerOptions, quote, relativeTime, shortFolder, windowOver, type BodyLine, type Item, type ListData, type ListState, type Picker, type View } from './model'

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

function itemLine(item: Item, isCursor: boolean, data: ListData): Segment[] {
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
        s.isUntitled ? { text: shownTitle(s), dim: true, ...pick } : { text: s.title, ...pick },
      ]
      if (s.branch !== undefined) out.push({ text: ` · ${s.branch}`, dim: true })
      out.push({ text: ` · ${relativeTime(s.lastActiveMs, data.now)}`, dim: true })

      return out
    }
  }
}

function bodyLine(line: BodyLine, view: View, state: ListState, data: ListData): Block {
  switch (line.kind) {
    case 'item':
      return { kind: 'line', key: line.item.key, segments: itemLine(line.item, cursorItem(view, state)?.key === line.item.key, data) }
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
  // One line: a line break in the draft shows as a space.
  const text = state.search.replace(/[\r\n\t]/g, ' ')
  if (text === '') return [{ text: '⌕ ', dim: true }, { text: ' ', inverse: true }, { text: ' Type to search titles, groups, folders and branches', dim: true }]
  const caret = Math.min(Math.max(0, state.caret), text.length)
  const style = { color: SEARCH_COLOR, bold: true } as const
  const out: Segment[] = [{ text: '⌕ ', dim: true }]
  if (caret > 0) out.push({ text: text.slice(0, caret), ...style })
  // The caret sits on a whole character (a surrogate pair stays together).
  const at = text.codePointAt(caret)
  const under = at === undefined ? ' ' : String.fromCodePoint(at)
  out.push({ text: under, ...style, inverse: true })
  const rest = text.slice(caret + (at === undefined ? 0 : under.length))
  if (rest !== '') out.push({ text: rest, ...style })

  return out
}

function hint(state: ListState): string {
  if (state.picker) return '↑↓ move · Enter or 1–9 put it there · Esc cancel'

  return state.search === ''
    ? '↑↓ move · Enter open/resume · ←→ fold · Tab next group · 1–9 pick · Ctrl+X X group · type to search · Esc close'
    : '↑↓ move · Enter resume · ←→ caret · Ctrl+X X group · Esc close and clear'
}

/** The group picker for one chat, in place of the list body (task 5, D-41 Proposed). */
function pickerBlocks(data: ListData, picker: Picker): Block[] {
  const session = data.sessions.find((s) => s.id === picker.sessionId)
  const assigned = data.assignments[picker.sessionId]
  const blocks: Block[] = [{ kind: 'line', key: 'picker-title', segments: [{ text: `  Put ${quote(session ? shownTitle(session) : picker.sessionId.slice(0, 8))} in a group, by hand:`, bold: true }] }]
  pickerOptions(data, picker.sessionId).forEach((option, i) => {
    const isOn = i === picker.cursor
    const pick = isOn ? { color: CURSOR_COLOR } : {}
    const number: Segment = { text: i < 9 ? `${i + 1} ` : '  ', dim: true }
    if (option.kind === 'rules') {
      blocks.push({ kind: 'line', key: 'picker:rules', segments: [cursorSegment(isOn), number, { text: '↩ Back to its rules', ...pick }] })

      return
    }
    const g = option.group
    const segments: Segment[] = [cursorSegment(isOn), number, marker(g.color, data), { text: g.name, bold: true, ...(isOn ? pick : g.color === 'default' ? {} : { color: TERMINAL_COLOR[g.color] }) }]
    if (assigned === g.id) segments.push({ text: '  (now, by hand)', dim: true })
    blocks.push({ kind: 'line', key: `picker:${g.id}`, segments })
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
  let room = maxRows - 1
  // The key hint is the first to go in a short band.
  if (room - SEARCH_ROWS - 1 >= 3) {
    blocks.push({ kind: 'line', key: 'hint', segments: [{ text: hint(state), dim: true }] })
    room -= 1
  }
  blocks.push({ kind: 'search', key: 'search', segments: searchSegments(state) })
  room -= SEARCH_ROWS
  if (state.notice) {
    blocks.push({ kind: 'line', key: 'notice', segments: [{ text: state.notice.text, ...(state.notice.tone === 'warning' ? { color: 'warning' } : {}) }] })
    room -= 1
  }

  if (state.picker) {
    // The picker stands in for the list body: its title, then the options
    // that fit, the one under the cursor always among them.
    const [title, ...options] = pickerBlocks(data, state.picker)
    const fit = Math.max(1, room - 1)
    const first = Math.min(Math.max(0, state.picker.cursor - fit + 1), Math.max(0, options.length - fit))
    if (title) blocks.push(title)
    blocks.push(...options.slice(first, first + fit))

    return { blocks, state }
  }
  const win = windowOver(view, state, room)
  for (const line of view.body.slice(win.top, win.top + win.rows)) blocks.push(bodyLine(line, view, state, data))
  if (win.above > 0 || win.below > 0) {
    const parts = [win.above > 0 ? `↑ ${win.above} more` : '', win.below > 0 ? `↓ ${win.below} more` : ''].filter((p) => p !== '')
    blocks.push({ kind: 'line', key: 'more', segments: [{ text: `  ${parts.join(' · ')}`, dim: true }] })
  }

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
