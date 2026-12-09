// `/groups` arguments: split, checked and turned into a command (SPEC §4.6).
// Pure: no `$`. Every error is one line saying what was wrong and an example
// of correct use (R-CMD-1).
//
// A name with spaces goes in quotes, double or single: "Mobile app". A rule's
// pattern is the rest of the line, so it needs no quotes (owner, 2026-12-08).

import type { GroupColor, RuleKind } from '../../types'
import { isColor, PALETTE, RULE_KINDS } from '../store/config'

export type Command =
  | { kind: 'overview' }
  | { kind: 'new'; name: string; color?: GroupColor }
  | { kind: 'rule'; group: string; ruleKind: RuleKind; pattern: string }
  | { kind: 'rules'; group?: string }
  | { kind: 'unrule'; group: string; index: number }
  | { kind: 'add'; group: string }
  | { kind: 'unassign' }
  | { kind: 'back' }
  | { kind: 'color'; group: string; color: GroupColor }
  | { kind: 'rename'; group: string; newName: string }
  | { kind: 'move'; group: string; direction: 'up' | 'down' }
  | { kind: 'delete'; group: string }

export type Parsed = { command: Command } | { error: string }

/** One example of correct use per subcommand, shown with its errors. */
export const EXAMPLES = {
  new: '/groups new Backend blue',
  newQuoted: '/groups new "Mobile app" green',
  rule: '/groups rule Backend folder ~/work/api*',
  rules: '/groups rules Backend',
  unrule: '/groups unrule Backend 1',
  add: '/groups add Backend',
  unassign: '/groups unassign',
  back: '/groups back',
  color: '/groups color Backend purple',
  rename: '/groups rename Backend "Backend API"',
  move: '/groups move Backend up',
  delete: '/groups delete Backend',
} as const

const SUBCOMMANDS = ['new', 'rule', 'rules', 'unrule', 'add', 'unassign', 'back', 'color', 'rename', 'move', 'delete'] as const

const fail = (what: string, example: string): Parsed => ({ error: `${what}. Example: ${example}` })

interface Token {
  text: string
  /** Where the token starts in the arguments, quote included. */
  start: number
  /** Where it ends, closing quote included. */
  end: number
}

/**
 * Splits on spaces, keeping "quoted" or 'quoted' text as one token. A quote
 * opens only at the start of a word (`Bob's` is one word). Stops after
 * `limit` tokens, leaving the rest unread.
 */
export function tokenize(args: string, limit = Infinity): { tokens: Token[] } | { error: string } {
  const tokens: Token[] = []
  let i = 0
  while (i < args.length && tokens.length < limit) {
    const c = args[i] ?? ''
    if (/\s/.test(c)) {
      i += 1
      continue
    }
    if (c === '"' || c === "'") {
      const end = args.indexOf(c, i + 1)
      if (end < 0) return { error: `Missing closing ${c} after ${args.slice(i, i + 20)}` }
      tokens.push({ text: args.slice(i + 1, end), start: i, end: end + 1 })
      i = end + 1
      continue
    }
    let end = i
    while (end < args.length && !/\s/.test(args[end] ?? '')) end += 1
    tokens.push({ text: args.slice(i, end), start: i, end })
    i = end
  }

  return { tokens }
}

const colorList = PALETTE.join(', ')

function color(text: string, example: string): GroupColor | { error: string } {
  const lower = text.toLowerCase()

  return isColor(lower) ? lower : { error: `Unknown color "${text}": use ${colorList}. Example: ${example}` }
}

function count(tokens: Token[], min: number, max: number, missing: string, example: string, tooMany = 'Too many words: put a name with spaces in quotes'): Parsed | undefined {
  if (tokens.length < min) return fail(missing, example)
  if (tokens.length > max) return fail(tooMany, example)

  return undefined
}

/** The command `/groups <args>` asks for, or a one-line error with an example (R-CMD-1). */
export function parseCommand(args: string): Parsed {
  const lead = tokenize(args, 1)
  const sub = 'tokens' in lead ? (lead.tokens[0]?.text.toLowerCase() ?? '') : ''
  // A rule's pattern is the rest of the line as typed: only the words before it are split.
  const split = tokenize(args, sub === 'rule' ? 3 : Infinity)
  if ('error' in split) return fail(split.error, sub === 'rule' ? EXAMPLES.rule : EXAMPLES.newQuoted)
  const [first, ...rest] = split.tokens
  if (!first) return { command: { kind: 'overview' } }
  const t = (n: number) => rest[n]?.text ?? ''

  switch (sub) {
    case 'new': {
      const bad = count(rest, 1, 2, 'Missing the group name', EXAMPLES.new) ?? (rest.length === 2 && !isColor(t(1).toLowerCase()) ? fail(`"${t(1)}" is not a color (use ${colorList}); a name with spaces goes in quotes`, EXAMPLES.newQuoted) : undefined)
      if (bad) return bad
      if (rest.length === 1) return { command: { kind: 'new', name: t(0) } }
      const c = color(t(1), EXAMPLES.new)

      return typeof c === 'object' ? c : { command: { kind: 'new', name: t(0), color: c } }
    }
    case 'rule': {
      if (rest.length < 1) return fail('Missing the group, the rule kind and the pattern', EXAMPLES.rule)
      if (rest.length < 2) return fail(`Missing the rule kind (${RULE_KINDS.join(', ')}) and the pattern`, EXAMPLES.rule)
      const kind = t(1).toLowerCase()
      if (!(RULE_KINDS as readonly string[]).includes(kind)) {
        // `rule My group name x`: a kind further on means the name has spaces and lacks quotes.
        const all = tokenize(args)
        const words = 'tokens' in all ? all.tokens.slice(1) : rest
        const at = words.findIndex((tok, i) => i > 1 && (RULE_KINDS as readonly string[]).includes(tok.text.toLowerCase()))
        if (at > 1) {
          const name = words.slice(0, at).map((tok) => tok.text).join(' ')
          const example = `/groups rule "${name}" ${args.slice(words[at]?.start ?? args.length).trim()}`

          return fail(`The group name "${name}" has spaces, so it goes in quotes`, example)
        }

        return fail(`Unknown rule kind "${t(1)}": use ${RULE_KINDS.join(', ')}`, EXAMPLES.rule)
      }
      // The pattern is the rest of the line as typed; quotes around all of it are dropped.
      let pattern = args.slice(rest[1]?.end ?? args.length).trim()
      if (pattern === '') return fail('Missing the pattern', EXAMPLES.rule)
      const q = pattern[0]
      if ((q === '"' || q === "'") && pattern.length > 1 && pattern.endsWith(q) && pattern.indexOf(q, 1) === pattern.length - 1) pattern = pattern.slice(1, -1)

      return { command: { kind: 'rule', group: t(0), ruleKind: kind as RuleKind, pattern } }
    }
    case 'rules':
      return count(rest, 0, 1, '', EXAMPLES.rules) ?? { command: rest.length === 0 ? { kind: 'rules' } : { kind: 'rules', group: t(0) } }
    case 'unrule': {
      const bad = count(rest, 2, 2, 'Missing the group or the rule number (see /groups rules)', EXAMPLES.unrule)
      if (bad) return bad
      if (!/^[1-9][0-9]{0,5}$/.test(t(1))) return fail(`"${t(1)}" is not a rule number (1, 2, … as /groups rules lists them)`, EXAMPLES.unrule)

      return { command: { kind: 'unrule', group: t(0), index: Number(t(1)) } }
    }
    case 'add':
      return count(rest, 1, 1, 'Missing the group to put this chat in', EXAMPLES.add) ?? { command: { kind: 'add', group: t(0) } }
    case 'unassign':
      return count(rest, 0, 0, '', EXAMPLES.unassign, '/groups unassign takes nothing after it: it acts on this chat') ?? { command: { kind: 'unassign' } }
    case 'back':
      return count(rest, 0, 0, '', EXAMPLES.back, '/groups back takes nothing after it') ?? { command: { kind: 'back' } }
    case 'color': {
      const bad = count(rest, 2, 2, `Missing the group or the color (${colorList})`, EXAMPLES.color)
      if (bad) return bad
      const c = color(t(1), EXAMPLES.color)

      return typeof c === 'object' ? c : { command: { kind: 'color', group: t(0), color: c } }
    }
    case 'rename':
      return count(rest, 2, 2, 'Missing the group or its new name', EXAMPLES.rename) ?? { command: { kind: 'rename', group: t(0), newName: t(1) } }
    case 'move': {
      const bad = count(rest, 2, 2, 'Missing the group or the direction (up, down)', EXAMPLES.move)
      if (bad) return bad
      const d = t(1).toLowerCase()
      if (d !== 'up' && d !== 'down') return fail(`"${t(1)}" is not a direction: use up or down`, EXAMPLES.move)

      return { command: { kind: 'move', group: t(0), direction: d } }
    }
    case 'delete':
      return count(rest, 1, 1, 'Missing the group to delete', EXAMPLES.delete) ?? { command: { kind: 'delete', group: t(0) } }
    default:
      return fail(`Unknown subcommand "${first.text}": use ${SUBCOMMANDS.join(', ')}`, EXAMPLES.new)
  }
}
