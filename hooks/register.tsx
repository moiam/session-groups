import type { EngineInterface, Register } from 'claude-code'

import { plainText } from './commands/markdown'
import { runGroups } from './commands/run'

// Wiring only: events → domain → UI (SPEC §5). P3: the /groups command, text
// output only; the grouped list in the band above the prompt comes in P4.

/** Registers /groups; if Claude Code refuses the name (F-67), says so once. */
async function registerCommand($: EngineInterface): Promise<void> {
  try {
    await $.command.register({
      name: 'groups',
      description: 'Sort your chats into groups: new, rule, rules, add, unassign, color, rename, move, delete',
      argumentHint: '[new|rule|rules|unrule|add|unassign|back|color|rename|move|delete]',
      isTerminalOnly: true,
    })
  } catch {
    $.ui.toast('Session Groups could not add /groups: another command has that name.')
  }
}

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    await registerCommand($)

    return next(e)
  })

  // The text is for the person only: it never goes to the model. A failure
  // says so in general terms, never with what was being read (R-SES-3). The
  // command is named literally so validate sees the hook answers its own
  // command (F-88).
  on('command.run', { command: 'groups' }, async ($, e) => ({ text: plainText(await runGroups($, e.args)), isTextDisplayOnly: true as const })).catch(() => ({
    text: 'Session Groups could not run that command. Nothing was changed.',
    isTextDisplayOnly: true as const,
  }))
}
