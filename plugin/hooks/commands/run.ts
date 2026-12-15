// `/groups <subcommand>` run: one parsed command in, the text to show out
// (SPEC §4.6). `/groups` alone opens the list (hooks/ui/, wired in register.tsx).
// Store errors become one-line messages with an example (R-CMD-1).

import type { Group, StoredConfig } from '../../types'
import type { Host } from '../host'
import { addGroup, addRule, assign, deleteGroupById, findGroup, MAX_NAME_LENGTH, MAX_PATTERN_LENGTH, moveGroup, recolorGroup, samePattern, removeRule, renameGroup, unassign, type Change, type ConfigError } from '../store/config'
import { readConfig, updateConfig, type StoreError } from '../store/store'
import { goBack } from './back'
import { EXAMPLES, parseCommand, type Command } from './parse'

const q = (name: string) => '«' + name + '»'

function groupNames(config: StoredConfig): string {
  return config.groups.length === 0 ? 'there are no groups yet' : `groups: ${config.groups.map((g) => g.name).join(', ')}`
}

/** One line for a store error: what was wrong and an example (R-CMD-1). */
/** A group name as it must be typed in a command: in quotes when it holds a space (S-9 review). */
function typed(name: string): string {
  return /\s/.test(name) ? '"' + name + '"' : name
}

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
      const ref = typed(group)

      return `${q(g?.name ?? group)} already has that rule${n > 0 ? ` (rule ${n})` : ''}. Example: /groups rules ${ref}`
    }
    case 'no-such-rule':
      return `${q(group)} has no rule with that number (see /groups rules ${typed(group)}). Example: ${EXAMPLES.unrule}`
    case 'already-first':
      return `${q(group)} is already first. Example: /groups move ${typed(group)} down`
    case 'already-last':
      return `${q(group)} is already last. Example: /groups move ${typed(group)} up`
    case 'newer-store':
      return NEWER_STORE_TEXT
    case 'store-full':
      return 'Your groups are too big to save: Claude Code keeps at most 4 MiB for a plugin. Nothing was changed. Deleting a group you no longer use frees the room its chats assigned by hand take.'
    case 'busy':
      return 'Your groups were busy in another session; nothing was changed. Try the command again.'
  }
}

async function change(host: Host, command: Command, f: (c: StoredConfig) => Change, done: (c: StoredConfig) => string): Promise<string> {
  const result = await updateConfig(host, f)
  if ('config' in result) return done(result.config)

  return errorText(result.error, (await readConfig(host)).config, command)
}

function ruleLines(group: Group): string {
  if (group.rules.length === 0) return `${q(group.name)}: no rules (chats join it only by hand)`

  return `${q(group.name)}: ${group.rules.map((r, i) => `${i + 1}. ${r.kind} ${r.pattern}`).join('  ')}`
}

/** Asks before deleting (SPEC §4.6); a dismissed or failed ask deletes nothing. */
async function confirmDelete(host: Host, group: Group, config: StoredConfig): Promise<boolean> {
  const assigned = Object.values(config.assignments).filter((id) => id === group.id).length
  const what = `Its ${group.rules.length} rule${group.rules.length === 1 ? '' : 's'} and ${assigned} chat${assigned === 1 ? '' : 's'} assigned by hand go with it; no chat is deleted`
  try {
    return (await host.ui.ask(`Delete the group ${q(group.name)}? ${what}.`, { options: ['Delete', 'Cancel'], header: 'Groups' })) === 'Delete'
  } catch {
    return false
  }
}

export const NEWER_STORE_TEXT = 'Your groups were saved by a newer version of Session Groups; update the plugin to use them. Nothing was changed.'

/** The text `/groups <args>` shows. */
export async function runGroups(host: Host, args: string): Promise<string> {
  const parsed = parseCommand(args)
  if ('error' in parsed) return parsed.error
  const command = parsed.command
  // Read as empty, a newer store would make every answer wrong ("no groups yet"): say why instead (S-9 review).
  if ((await readConfig(host)).isNewer) return NEWER_STORE_TEXT

  switch (command.kind) {
    case 'overview':
      // register.tsx opens the list for /groups alone; this text is never shown there.
      return 'The /groups list opens above the prompt.'
    case 'new':
      return change(host, command, (c) => addGroup(c, command.name, command.color), (c) => {
        const g = c.groups[c.groups.length - 1]
        const name = g?.name ?? command.name
        const ref = typed(name)

        return `Created ${q(name)} (${g?.color ?? 'default'}). Add a rule: /groups rule ${ref} folder ~/work/*, or put this chat in it: /groups add ${ref}`
      })
    case 'rule':
      return change(host, command, (c) => addRule(c, command.group, command.ruleKind, command.pattern), (c) => {
        const g = findGroup(c, command.group)

        return g ? `Added to ${q(g.name)}: ${g.rules.length}. ${command.ruleKind} ${command.pattern.trim()}` : ''
      })
    case 'rules': {
      const { config } = await readConfig(host)
      if (command.group === undefined) return config.groups.length === 0 ? `No groups yet. Example: ${EXAMPLES.new}` : config.groups.map(ruleLines).join('\n')
      const g = findGroup(config, command.group)

      return g ? ruleLines(g) : errorText('no-such-group', config, command)
    }
    case 'unrule':
      return change(host, command, (c) => removeRule(c, command.group, command.index - 1), (c) => `Removed rule ${command.index} from ${q(findGroup(c, command.group)?.name ?? command.group)}.`)
    case 'add': {
      const id = await host.session.id()

      return change(host, command, (c) => assign(c, id, command.group), (c) => `This chat is now in ${q(findGroup(c, command.group)?.name ?? command.group)}, by hand. /groups unassign hands it back to the rules.`)
    }
    case 'unassign': {
      const id = await host.session.id()
      const { config } = await readConfig(host)
      if (!Object.hasOwn(config.assignments, id)) return 'This chat was not assigned by hand: its rules decide its group.'

      return change(host, command, (c) => unassign(c, id), () => 'This chat is back with the rules.')
    }
    case 'back':
      return goBack(host)
    case 'color':
      return change(host, command, (c) => recolorGroup(c, command.group, command.color), (c) => `${q(findGroup(c, command.group)?.name ?? command.group)} is now ${command.color}.`)
    case 'rename':
      return change(host, command, (c) => renameGroup(c, command.group, command.newName), () => `Renamed to ${q(command.newName.trim())}; its rules and chats stay.`)
    case 'move':
      return change(host, command, (c) => moveGroup(c, command.group, command.direction), (c) => `Order now: ${c.groups.map((g) => g.name).join(', ')}.`)
    case 'delete': {
      const { config } = await readConfig(host)
      const group = findGroup(config, command.group)
      if (!group) return errorText('no-such-group', config, command)
      if (!(await confirmDelete(host, group, config))) return `Not deleted: ${q(group.name)} stays as it was.`
      // The dialog can stay open a long time: delete the group that was confirmed, by ID.
      let name = group.name
      const result = await updateConfig(host, (c) => {
        name = c.groups.find((g) => g.id === group.id)?.name ?? name

        return deleteGroupById(c, group.id)
      })
      if ('config' in result) return `Deleted ${q(name)}, its rules and its chats assigned by hand. No chat was deleted.`
      if (result.error === 'no-such-group') return `${q(group.name)} was already deleted in another chat. Nothing else was changed.`

      return errorText(result.error, (await readConfig(host)).config, command)
    }
  }
}
