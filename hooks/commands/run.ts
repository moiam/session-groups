// `/groups` run: one parsed command in, the text to show out (SPEC §4.6).
// Text only in P3; the grouped list in the band above the prompt is P4.
// Store errors become one-line messages with an example (R-CMD-1).

import type { EngineInterface } from 'claude-code'

import type { Group, StoredConfig } from '../../types'
import { bucketSessions } from '../rules/match'
import { claudeConfigDir, readSessions } from '../sessions/read'
import { addGroup, addRule, assign, deleteGroupById, findGroup, MAX_NAME_LENGTH, MAX_PATTERN_LENGTH, moveGroup, recolorGroup, samePattern, removeRule, renameGroup, unassign, type Change, type ConfigError } from '../store/config'
import { readConfig, updateConfig, type StoreError } from '../store/store'
import { EXAMPLES, parseCommand, type Command } from './parse'

/** Titles shown per group in the text overview. */
const OVERVIEW_TITLES = 5

const q = (name: string) => `«${name}»`

function groupNames(config: StoredConfig): string {
  return config.groups.length === 0 ? 'there are no groups yet' : `groups: ${config.groups.map((g) => g.name).join(', ')}`
}

/** One line for a store error: what was wrong and an example (R-CMD-1). */
export function errorText(error: ConfigError | StoreError, config: StoredConfig, command: Command): string {
  const example = command.kind in EXAMPLES ? EXAMPLES[command.kind as keyof typeof EXAMPLES] : EXAMPLES.new
  const group = ('group' in command ? command.group : undefined) ?? ''
  const firstGroup = config.groups[0]?.name ?? 'Backend'
  switch (error) {
    case 'no-such-group':
      return config.groups.length === 0
        ? `No group named "${group}": there are no groups yet. Example: ${EXAMPLES.new}`
        : `No group named "${group}" (${groupNames(config)}). Example: ${example.replace('Backend', () => (/\s/.test(firstGroup) ? `"${firstGroup}"` : firstGroup))}`
    case 'name-empty':
      return `The group name is empty. Example: ${EXAMPLES.new}`
    case 'name-too-long':
      return `The group name is longer than ${MAX_NAME_LENGTH} characters. Example: ${EXAMPLES.new}`
    case 'name-bad-character':
      return `A group name can't hold tabs, line breaks or other control characters. Example: ${EXAMPLES.newQuoted}`
    case 'name-taken':
      return `A group with that name already exists (names ignore case; ${groupNames(config)}). Example: ${EXAMPLES.rename}`
    case 'pattern-empty':
      return `The pattern is empty. Example: ${EXAMPLES.rule}`
    case 'pattern-too-long':
      return `The pattern is longer than ${MAX_PATTERN_LENGTH} characters. Example: ${EXAMPLES.rule}`
    case 'pattern-bad-character':
      return `A pattern can't hold tabs, line breaks or other control characters. Example: ${EXAMPLES.rule}`
    case 'rule-exists': {
      const g = findGroup(config, group)
      const n = command.kind === 'rule' && g ? g.rules.findIndex((r) => r.kind === command.ruleKind && samePattern(r.kind, r.pattern, command.pattern.trim())) + 1 : 0
      const ref = /\s/.test(group) ? `"${group}"` : group

      return `${q(g?.name ?? group)} already has that rule${n > 0 ? ` (rule ${n})` : ''}. Example: /groups rules ${ref}`
    }
    case 'no-such-rule':
      return `${q(group)} has no rule with that number (see /groups rules ${group}). Example: ${EXAMPLES.unrule}`
    case 'already-first':
      return `${q(group)} is already first. Example: /groups move ${group} down`
    case 'already-last':
      return `${q(group)} is already last. Example: /groups move ${group} up`
    case 'newer-store':
      return 'Your groups were saved by a newer version of Session Groups; update the plugin to change them. Nothing was changed.'
    case 'busy':
      return 'Your groups were busy in another session; nothing was changed. Try the command again.'
  }
}

async function change($: EngineInterface, command: Command, f: (c: StoredConfig) => Change, done: (c: StoredConfig) => string): Promise<string> {
  const result = await updateConfig($, f)
  if ('config' in result) return done(result.config)

  return errorText(result.error, (await readConfig($)).config, command)
}

function ruleLines(group: Group): string {
  if (group.rules.length === 0) return `${q(group.name)}: no rules (chats join it only by hand)`

  return `${q(group.name)}: ${group.rules.map((r, i) => `${i + 1}. ${r.kind} ${r.pattern}`).join('  ')}`
}

async function overview($: EngineInterface): Promise<string> {
  const { config } = await readConfig($)
  if (config.groups.length === 0) {
    return `No groups yet. Create one with ${EXAMPLES.new}, then add rules (${EXAMPLES.rule}) or put this chat in it (${EXAMPLES.add}).`
  }
  const dir = await claudeConfigDir($)
  const sessions = dir === undefined ? [] : await readSessions($, dir)
  const home = await $.env.get('HOME')
  const current = await $.session.id()
  const lines: string[] = []
  for (const bucket of bucketSessions(sessions, config.groups, config.assignments, home)) {
    const head = bucket.group ? `● ${bucket.group.name} (${bucket.group.color})` : '  Ungrouped'
    lines.push(`${head}: ${bucket.sessions.length} chat${bucket.sessions.length === 1 ? '' : 's'}`)
    // Fewer than 4 leading spaces: markdown never takes a row for a code block (F-91).
    for (const s of bucket.sessions.slice(0, OVERVIEW_TITLES)) lines.push(`${s.id === current ? ' ◆' : '  '} ${s.title}${s.branch ? ` · ${s.branch}` : ''}`)
    if (bucket.sessions.length > OVERVIEW_TITLES) lines.push(`   … ${bucket.sessions.length - OVERVIEW_TITLES} more`)
  }

  return lines.join('\n')
}

/** Asks before deleting (SPEC §4.6); a dismissed or failed ask deletes nothing. */
async function confirmDelete($: EngineInterface, group: Group, config: StoredConfig): Promise<boolean> {
  const assigned = Object.values(config.assignments).filter((id) => id === group.id).length
  const what = `Its ${group.rules.length} rule${group.rules.length === 1 ? '' : 's'} and ${assigned} chat${assigned === 1 ? '' : 's'} assigned by hand go with it; no chat is deleted`
  try {
    return (await $.ui.ask(`Delete the group ${q(group.name)}? ${what}.`, { options: ['Delete', 'Cancel'], header: 'Groups' })) === 'Delete'
  } catch {
    return false
  }
}

/** The text `/groups <args>` shows. */
export async function runGroups($: EngineInterface, args: string): Promise<string> {
  const parsed = parseCommand(args)
  if ('error' in parsed) return parsed.error
  const command = parsed.command

  switch (command.kind) {
    case 'overview':
      return overview($)
    case 'new':
      return change($, command, (c) => addGroup(c, command.name, command.color), (c) => {
        const g = c.groups[c.groups.length - 1]
        const name = g?.name ?? command.name
        const ref = /\s/.test(name) ? `"${name}"` : name

        return `Created ${q(name)} (${g?.color ?? 'default'}). Add a rule: /groups rule ${ref} folder ~/work/*, or put this chat in it: /groups add ${ref}`
      })
    case 'rule':
      return change($, command, (c) => addRule(c, command.group, command.ruleKind, command.pattern), (c) => {
        const g = findGroup(c, command.group)

        return g ? `Added to ${q(g.name)}: ${g.rules.length}. ${command.ruleKind} ${command.pattern.trim()}` : ''
      })
    case 'rules': {
      const { config } = await readConfig($)
      if (command.group === undefined) return config.groups.length === 0 ? `No groups yet. Example: ${EXAMPLES.new}` : config.groups.map(ruleLines).join('\n')
      const g = findGroup(config, command.group)

      return g ? ruleLines(g) : errorText('no-such-group', config, command)
    }
    case 'unrule':
      return change($, command, (c) => removeRule(c, command.group, command.index - 1), (c) => `Removed rule ${command.index} from ${q(findGroup(c, command.group)?.name ?? command.group)}.`)
    case 'add': {
      const id = await $.session.id()

      return change($, command, (c) => assign(c, id, command.group), (c) => `This chat is now in ${q(findGroup(c, command.group)?.name ?? command.group)}, by hand. /groups unassign hands it back to the rules.`)
    }
    case 'unassign': {
      const id = await $.session.id()
      const { config } = await readConfig($)
      if (!Object.hasOwn(config.assignments, id)) return 'This chat was not assigned by hand: its rules decide its group.'

      return change($, command, (c) => unassign(c, id), () => 'This chat is back with the rules.')
    }
    case 'back':
      return 'Nothing to go back to yet: /groups back returns to the chat you left from the grouped list, which comes in a later version.'
    case 'color':
      return change($, command, (c) => recolorGroup(c, command.group, command.color), (c) => `${q(findGroup(c, command.group)?.name ?? command.group)} is now ${command.color}.`)
    case 'rename':
      return change($, command, (c) => renameGroup(c, command.group, command.newName), () => `Renamed to ${q(command.newName.trim())}; its rules and chats stay.`)
    case 'move':
      return change($, command, (c) => moveGroup(c, command.group, command.direction), (c) => `Order now: ${c.groups.map((g) => g.name).join(', ')}.`)
    case 'delete': {
      const { config } = await readConfig($)
      const group = findGroup(config, command.group)
      if (!group) return errorText('no-such-group', config, command)
      if (!(await confirmDelete($, group, config))) return `Not deleted: ${q(group.name)} stays as it was.`
      // The dialog can stay open a long time: delete the group that was confirmed, by ID.
      let name = group.name
      const result = await updateConfig($, (c) => {
        name = c.groups.find((g) => g.id === group.id)?.name ?? name

        return deleteGroupById(c, group.id)
      })
      if ('config' in result) return `Deleted ${q(name)}, its rules and its chats assigned by hand. No chat was deleted.`
      if (result.error === 'no-such-group') return `${q(group.name)} was already deleted in another chat. Nothing else was changed.`

      return errorText(result.error, (await readConfig($)).config, command)
    }
  }
}
