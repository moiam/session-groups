// The stored configuration: its shape, how a stored value is checked, and
// every change the commands make (R-GRP-1 to R-GRP-4, R-CLR-1, R-RULE-8,
// R-PNL-11). Pure functions over plain values: store.ts does the reading and
// writing. Each change answers a new config or an error code; the commands
// turn codes into messages (R-CMD-1).

import type { Group, GroupColor, Rule, RuleKind, StoredConfig } from '../../types'

export const CONFIG_VERSION = 1

/**
 * Every color, in the order they are offered: `default`, soft, for a group
 * given none (D-38), then `/color`'s eight, ordered so neighbouring groups
 * differ most in hue (R-CLR-1, D-31).
 */
export const PALETTE: readonly GroupColor[] = ['default', 'blue', 'orange', 'green', 'pink', 'cyan', 'yellow', 'purple', 'red']

/** A new group's color when none is given (D-38). */
export const DEFAULT_COLOR: GroupColor = 'default'

export const RULE_KINDS: readonly RuleKind[] = ['folder', 'branch', 'name']

export const MAX_NAME_LENGTH = 40
export const MAX_PATTERN_LENGTH = 200

export type ConfigError =
  | 'name-empty'
  | 'name-too-long'
  | 'name-bad-character'
  | 'name-taken'
  | 'no-such-group'
  | 'pattern-empty'
  | 'pattern-too-long'
  | 'pattern-bad-character'
  | 'no-such-rule'
  /** The group already has that rule (R-RULE-9, D-39). */
  | 'rule-exists'
  | 'already-first'
  | 'already-last'

export type Change = { config: StoredConfig } | { error: ConfigError }

export function emptyConfig(): StoredConfig {
  return { version: CONFIG_VERSION, nextId: 1, groups: [], assignments: {} }
}

// --- Checks ------------------------------------------------------------------

/** Tabs, newlines and other control characters would break a list row. */
const CONTROL = /[\u0000-\u001f\u007f]/

const length = (text: string) => Array.from(text).length

/** Why `name` can't name a group, or `undefined` when it can (R-GRP-1). `except` is the group being renamed. */
export function nameError(name: string, groups: readonly Group[], except?: string): ConfigError | undefined {
  if (name.trim() === '') return 'name-empty'
  if (CONTROL.test(name)) return 'name-bad-character'
  if (length(name) > MAX_NAME_LENGTH) return 'name-too-long'
  const lower = name.toLowerCase()
  if (groups.some((g) => g.id !== except && g.name.toLowerCase() === lower)) return 'name-taken'

  return undefined
}

export function patternError(pattern: string): ConfigError | undefined {
  if (pattern.trim() === '') return 'pattern-empty'
  if (CONTROL.test(pattern)) return 'pattern-bad-character'
  if (length(pattern) > MAX_PATTERN_LENGTH) return 'pattern-too-long'

  return undefined
}

export function isColor(value: unknown): value is GroupColor {
  return typeof value === 'string' && (PALETTE as readonly string[]).includes(value)
}

/** The group named `name`, ignoring case (names are unique that way, R-GRP-1). */
export function findGroup(config: StoredConfig, name: string): Group | undefined {
  const lower = name.trim().toLowerCase()

  return config.groups.find((g) => g.name.toLowerCase() === lower)
}

// --- Reading a stored value ----------------------------------------------------

export interface Parsed {
  config: StoredConfig
  /** Stored entries left out because they were damaged or unknown. */
  dropped: number
  /** Written by a newer plugin: shown, never overwritten. */
  isNewer: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseRule(value: unknown): Rule | undefined {
  if (!isRecord(value)) return undefined
  const { kind, pattern } = value
  if (typeof kind !== 'string' || !(RULE_KINDS as readonly string[]).includes(kind)) return undefined
  if (typeof pattern !== 'string' || patternError(pattern) !== undefined) return undefined

  return { kind: kind as RuleKind, pattern }
}

/**
 * The config a stored value holds. Anything damaged is left out, one entry at
 * a time, never the whole: a group with a bad name or color, a rule of an
 * unknown kind, an assignment to a group that isn't there. Nothing stored is
 * trusted, since `$.store` holds untyped JSON (F-79).
 */
export function parseConfig(raw: unknown): Parsed {
  const config = emptyConfig()
  if (raw === undefined) return { config, dropped: 0, isNewer: false }
  if (!isRecord(raw)) return { config, dropped: 1, isNewer: false }
  if (typeof raw.version === 'number' && raw.version > CONFIG_VERSION) return { config, dropped: 0, isNewer: true }

  let dropped = 0
  const groups: Group[] = []
  const ids = new Set<string>()
  for (const g of Array.isArray(raw.groups) ? raw.groups : []) {
    const ok =
      isRecord(g) && typeof g.id === 'string' && g.id !== '' && !ids.has(g.id) && typeof g.name === 'string' &&
      nameError(g.name, groups) === undefined && isColor(g.color) && Array.isArray(g.rules)
    if (!ok) {
      dropped += 1
      continue
    }
    const rules: Rule[] = []
    for (const r of g.rules as unknown[]) {
      const rule = parseRule(r)
      if (rule) rules.push(rule)
      else dropped += 1
    }
    ids.add(g.id as string)
    groups.push({ id: g.id as string, name: g.name as string, color: g.color as GroupColor, rules })
  }
  if (raw.groups !== undefined && !Array.isArray(raw.groups)) dropped += 1
  config.groups = groups

  if (isRecord(raw.assignments)) {
    for (const [sessionId, groupId] of Object.entries(raw.assignments)) {
      if (typeof groupId === 'string' && ids.has(groupId)) config.assignments[sessionId] = groupId
      else dropped += 1
    }
  } else if (raw.assignments !== undefined) dropped += 1

  // The next ID stays above every ID in use, whatever was stored.
  const used = groups.map((g) => Number(/^g(\d+)$/.exec(g.id)?.[1] ?? 0))
  const stored = typeof raw.nextId === 'number' && Number.isSafeInteger(raw.nextId) && raw.nextId > 0 ? raw.nextId : 1
  config.nextId = Math.max(stored, ...used.map((n) => n + 1))

  if (isRecord(raw.back) && typeof raw.back.sessionId === 'string' && raw.back.sessionId !== '') config.back = { sessionId: raw.back.sessionId }
  else if (raw.back !== undefined) dropped += 1

  return { config, dropped, isNewer: false }
}

// --- Changes -------------------------------------------------------------------

function withGroups(config: StoredConfig, groups: Group[]): StoredConfig {
  return { ...config, groups }
}

/** A new group, placed last, `default` unless a color is given (R-GRP-1, R-GRP-4, D-38). Its collapse state isn't kept (D-37). */
export function addGroup(config: StoredConfig, name: string, color?: GroupColor): Change {
  const clean = name.trim()
  const error = nameError(clean, config.groups)
  if (error) return { error }
  const group: Group = { id: `g${config.nextId}`, name: clean, color: color ?? DEFAULT_COLOR, rules: [] }

  return { config: { ...withGroups(config, [...config.groups, group]), nextId: config.nextId + 1 } }
}

function changeGroup(config: StoredConfig, name: string, f: (g: Group) => Group | ConfigError): Change {
  const group = findGroup(config, name)
  if (!group) return { error: 'no-such-group' }
  const changed = f(group)
  if (typeof changed === 'string') return { error: changed }

  return { config: withGroups(config, config.groups.map((g) => (g.id === group.id ? changed : g))) }
}

/** A new name; the ID stays, so chats assigned by hand stay too (R-GRP-1). */
export function renameGroup(config: StoredConfig, name: string, newName: string): Change {
  const clean = newName.trim()

  return changeGroup(config, name, (g) => nameError(clean, config.groups, g.id) ?? { ...g, name: clean })
}

export function recolorGroup(config: StoredConfig, name: string, color: GroupColor): Change {
  return changeGroup(config, name, (g) => ({ ...g, color }))
}

/** One place up or down: display order and rule priority change together (R-GRP-2). */
export function moveGroup(config: StoredConfig, name: string, direction: 'up' | 'down'): Change {
  const group = findGroup(config, name)
  if (!group) return { error: 'no-such-group' }
  const from = config.groups.indexOf(group)
  const to = direction === 'up' ? from - 1 : from + 1
  if (to < 0) return { error: 'already-first' }
  if (to >= config.groups.length) return { error: 'already-last' }
  const groups = [...config.groups]
  groups.splice(from, 1)
  groups.splice(to, 0, group)

  return { config: withGroups(config, groups) }
}

/** Removes the group, its rules and the chats assigned to it by hand; sessions are never touched (R-GRP-3). */
export function deleteGroup(config: StoredConfig, name: string): Change {
  const group = findGroup(config, name)
  if (!group) return { error: 'no-such-group' }
  const assignments = Object.fromEntries(Object.entries(config.assignments).filter(([, id]) => id !== group.id))

  return { config: { ...withGroups(config, config.groups.filter((g) => g.id !== group.id)), assignments } }
}

/** Renames the group with ID `id`, whatever it is called now (the list, D-45). */
export function renameGroupById(config: StoredConfig, id: string, newName: string): Change {
  const group = config.groups.find((g) => g.id === id)

  return group ? renameGroup(config, group.name, newName) : { error: 'no-such-group' }
}

/** Gives the group with ID `id` another color (the list, D-45). */
export function recolorGroupById(config: StoredConfig, id: string, color: GroupColor): Change {
  const group = config.groups.find((g) => g.id === id)

  return group ? recolorGroup(config, group.name, color) : { error: 'no-such-group' }
}

/**
 * Deletes the group with ID `id`, whatever it is called now: a delete the
 * person confirmed acts on the group they were asked about, even if another
 * session renamed it or gave its old name to a new group meanwhile.
 */
export function deleteGroupById(config: StoredConfig, id: string): Change {
  const group = config.groups.find((g) => g.id === id)

  return group ? deleteGroup(config, group.name) : { error: 'no-such-group' }
}

/**
 * Whether two patterns of one kind say the same (R-RULE-9): names match
 * ignoring case, and a folder's trailing `/` changes nothing (R-RULE-2).
 */
export function samePattern(kind: RuleKind, a: string, b: string): boolean {
  if (kind === 'name') return a.toLowerCase() === b.toLowerCase()
  if (kind === 'folder') return a.replace(/\/+$/, '') === b.replace(/\/+$/, '')

  return a === b
}

/** Adds a rule last; one the group already has is refused (R-RULE-9, D-39). */
export function addRule(config: StoredConfig, name: string, kind: RuleKind, pattern: string): Change {
  const clean = pattern.trim()

  return changeGroup(config, name, (g) => {
    const bad = patternError(clean)
    if (bad) return bad
    if (g.rules.some((r) => r.kind === kind && samePattern(kind, r.pattern, clean))) return 'rule-exists'

    return { ...g, rules: [...g.rules, { kind, pattern: clean }] }
  })
}

/** Removes the rule at `index`, counted from 0 in the group's order. */
export function removeRule(config: StoredConfig, name: string, index: number): Change {
  return changeGroup(config, name, (g) =>
    Number.isInteger(index) && index >= 0 && index < g.rules.length ? { ...g, rules: g.rules.filter((_, i) => i !== index) } : 'no-such-rule',
  )
}

/** Puts one chat in a group by hand, replacing any earlier assignment (R-RULE-8). */
export function assign(config: StoredConfig, sessionId: string, name: string): Change {
  const group = findGroup(config, name)
  if (!group) return { error: 'no-such-group' }

  return { config: { ...config, assignments: { ...config.assignments, [sessionId]: group.id } } }
}

/** Puts one chat in the group with ID `groupId`, whatever it is called now (the list's picker, R-RULE-8). */
export function assignById(config: StoredConfig, sessionId: string, groupId: string): Change {
  const group = config.groups.find((g) => g.id === groupId)

  return group ? assign(config, sessionId, group.name) : { error: 'no-such-group' }
}

/**
 * Puts several chats in the group with ID `groupId` by hand, or (undefined)
 * hands them all back to the rules: one change, so all move or none (D-42).
 */
export function assignAll(config: StoredConfig, sessionIds: readonly string[], groupId: string | undefined): Change {
  let c = config
  for (const id of sessionIds) {
    const r = groupId === undefined ? unassign(c, id) : assignById(c, id, groupId)
    if ('error' in r) return r
    c = r.config
  }

  return { config: c }
}

/** Makes a group called `name` and puts these chats in it by hand: one change (D-42). */
export function addGroupWith(config: StoredConfig, name: string, sessionIds: readonly string[]): Change {
  const made = addGroup(config, name)
  if ('error' in made) return made
  const group = made.config.groups[made.config.groups.length - 1]

  return group ? assignAll(made.config, sessionIds, group.id) : { error: 'no-such-group' }
}

/** Hands a chat back to the rules (R-RULE-8). Not assigned: nothing changes. */
export function unassign(config: StoredConfig, sessionId: string): Change {
  const assignments: Record<string, string> = { ...config.assignments }
  delete assignments[sessionId]

  return { config: { ...config, assignments } }
}

/** Remembers the chat to return to (R-PNL-11). */
export function setBack(config: StoredConfig, sessionId: string): Change {
  return { config: { ...config, back: { sessionId } } }
}
