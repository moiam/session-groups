// Rule matching (SPEC §4.2, R-RULE-1 to R-RULE-8). Pure functions: plain
// values in, plain values out; no `$`, no other hooks/ folder (S-4 rule S4-4).
// Nothing is cached or stored: membership is computed each time (R-RULE-5).

import type { Assignments, Group, Rule, Session } from '../../types'

/** Code points, so `?` takes one character even outside the BMP (an emoji). */
function chars(text: string): string[] {
  return Array.from(text)
}

/**
 * Whether `value` matches the glob `pattern` (R-RULE-2): `*` takes any run of
 * characters, `/` included, `?` one character, everything else is literal.
 * Walks both strings once, going back only to the last `*`, so no pattern
 * can make it slow (no regular expression is built from user input).
 */
export function globMatch(pattern: string, value: string): boolean {
  const p = chars(pattern)
  const v = chars(value)
  let pi = 0
  let vi = 0
  let star = -1
  let starAt = 0
  while (vi < v.length) {
    if (pi < p.length && (p[pi] === '?' || (p[pi] !== '*' && p[pi] === v[vi]))) {
      pi += 1
      vi += 1
    } else if (pi < p.length && p[pi] === '*') {
      star = pi
      starAt = vi
      pi += 1
    } else if (star >= 0) {
      pi = star + 1
      starAt += 1
      vi = starAt
    } else {
      return false
    }
  }
  while (pi < p.length && p[pi] === '*') pi += 1

  return pi === p.length
}

/**
 * A folder pattern as it is matched: a leading `~` turned into `home`
 * (R-RULE-2) and trailing slashes dropped, as a folder never ends in one.
 * With no `home` known, a `~` pattern stays as typed and matches no folder.
 */
export function expandFolderPattern(pattern: string, home: string | undefined): string {
  let out = pattern
  if (home !== undefined && home !== '' && (out === '~' || out.startsWith('~/'))) out = home.replace(/\/+$/, '') + out.slice(1)
  if (out.length > 1) out = out.replace(/\/+$/, '')

  return out
}

/**
 * Whether one rule matches a session (R-RULE-1, R-RULE-2, R-RULE-6).
 * `folder` and `branch` match case-sensitively, `name` ignoring case. A
 * session with no branch matches no branch rule, and one whose folder is a
 * guess matches no folder rule.
 */
export function ruleMatches(rule: Rule, session: Session, home: string | undefined): boolean {
  switch (rule.kind) {
    case 'folder':
      return session.folderIsGuess !== true && globMatch(expandFolderPattern(rule.pattern, home), session.folder)
    case 'branch':
      return session.branch !== undefined && globMatch(rule.pattern, session.branch)
    case 'name':
      return globMatch(rule.pattern.toLowerCase(), session.title.toLowerCase())
  }
}

/**
 * The group a session belongs to, or `undefined` for Ungrouped (R-RULE-3,
 * R-RULE-4). A manual assignment to a group that still exists wins (R-RULE-8);
 * otherwise groups are tried in position order and rules in their order, and
 * the first match wins.
 */
export function groupOf(session: Session, groups: readonly Group[], assignments: Assignments, home: string | undefined): Group | undefined {
  const assigned = Object.hasOwn(assignments, session.id) ? assignments[session.id] : undefined
  if (assigned !== undefined) {
    const group = groups.find((g) => g.id === assigned)
    if (group) return group
  }
  for (const group of groups) {
    if (group.rules.some((rule) => ruleMatches(rule, session, home))) return group
  }

  return undefined
}

export interface Bucket {
  /** `undefined` is Ungrouped. */
  group: Group | undefined
  sessions: Session[]
}

/**
 * Every group in position order with its sessions, then Ungrouped, always
 * last (R-GRP-2, R-RULE-4). Sessions keep the order they came in. A group
 * with no sessions is still listed; Ungrouped is listed only when it has some.
 */
export function bucketSessions(sessions: readonly Session[], groups: readonly Group[], assignments: Assignments, home: string | undefined): Bucket[] {
  const byId = new Map<string, Session[]>(groups.map((g) => [g.id, []]))
  const ungrouped: Session[] = []
  for (const session of sessions) {
    const group = groupOf(session, groups, assignments, home)
    if (group) byId.get(group.id)?.push(session)
    else ungrouped.push(session)
  }
  const out: Bucket[] = groups.map((group) => ({ group, sessions: byId.get(group.id) ?? [] }))
  if (ungrouped.length > 0) out.push({ group: undefined, sessions: ungrouped })

  return out
}
