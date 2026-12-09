import type { EngineInterface, Register } from 'claude-code'

import { plainText } from './commands/markdown'
import { parseCommand } from './commands/parse'
import { runGroups } from './commands/run'
import { listChange, listEdit, listKey, openList, renderList, startList } from './ui/list'

// Wiring only: events → domain → UI (SPEC §5). `/groups` alone opens the list
// in the band above the prompt; its subcommands answer with text.

/** Registers /groups; if Claude Code refuses the name (F-67), says so once. */
async function registerCommand($: EngineInterface): Promise<void> {
  try {
    await $.command.register({
      name: 'groups',
      description: 'Your chats in color-coded groups: search and resume any of them. Subcommands: new, rule, rules, unrule, add, unassign, back, color, rename, move, delete',
      argumentHint: '[new|rule|rules|unrule|add|unassign|back|color|rename|move|delete]',
      isTerminalOnly: true,
    })
  } catch {
    $.ui.toast('Session Groups could not add the /groups command.')
  }
}

export const register: Register = (on, options) => {
  // R-SET-1: symbols unless the person chose emoji (F-68).
  startList(options.marker_style === 'emoji' ? 'emoji' : 'symbols')

  on('session.start', async ($, e, next) => {
    await registerCommand($)

    return next(e)
  })

  // The text is for the person only: it never goes to the model. A failure
  // says so in general terms, never with what was being read (R-SES-3). The
  // command is named literally so validate sees the hook answers its own
  // command (F-88).
  on('command.run', { command: 'groups' }, async ($, e) => {
    const parsed = parseCommand(e.args)
    if ('command' in parsed && parsed.command.kind === 'overview') {
      // R-PNL-1: the list opens in the band; keys typed at the prompt drive it.
      await openList($)

      return {}
    }

    return { text: plainText(await runGroups($, e.args)), isTextDisplayOnly: true as const }
  }).catch(() => ({
    text: 'Session Groups could not run that command. Nothing was changed.',
    isTextDisplayOnly: true as const,
  }))

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => renderList($, e, next))
  on('ui.key', { component: 'Prompt' }, ($, e, next) => listKey($, e, next))
  on('prompt.edit', ($, e, next) => listEdit($, e, next))
  on('prompt.change', ($, e, next) => listChange($, e, next))
}
