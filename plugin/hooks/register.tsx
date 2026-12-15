import type { EngineInterface, Register } from 'claude-code'

import { plainText } from './commands/markdown'
import { parseCommand } from './commands/parse'
import { runGroups } from './commands/run'
import type { Host } from './host'
import { drawBlocks } from './ui/draw'
import { listBlocks, listChange, listEdit, listKey, openList, startList } from './ui/list'

// Wiring only: events → domain → UI (SPEC §5). `/groups` alone opens the list
// in the band above the prompt; its subcommands answer with text.
//
// The only file that touches the engine object a hook receives. The directory
// lists a mod's calls from this file's source, so each is written out plainly
// here, and the object goes only to functions of this file (S4-9).

/** The engine's calls the plugin uses, and no others, as the functions the rest of it works with. */
function hostOf($: EngineInterface): Host {
  return {
    clock: {
      now: () => $.clock.now(),
      sleep: (ms) => $.clock.sleep(ms),
    },
    env: {
      configDir: () => $.env.get('CLAUDE_CONFIG_DIR'),
      home: () => $.env.get('HOME'),
    },
    // Only hooks/sessions/ uses these two (rule S4-9).
    fs: {
      list: (path) => $.fs.list(path),
      read: (path, range) => $.fs.read(path, range),
    },
    prompt: {
      fill: (box) => $.prompt.fill(box),
      paint: (paint) => $.prompt.paint(paint),
      read: () => $.prompt.read(),
    },
    session: {
      cwd: () => $.session.cwd(),
      id: () => $.session.id(),
      info: () => $.session.info(),
      load: (session) => $.session.load(session),
    },
    store: {
      get: (key) => $.store.get(key),
      getVersioned: (key) => $.store.get(key, { isVersioned: true }),
      set: (key, value, condition) => $.store.set(key, value, condition),
    },
    ui: {
      ask: (question, options) => $.ui.ask(question, options),
      redraw: () => $.ui.invalidate('ui.render'),
      toast: (text) => $.ui.toast(text),
    },
  }
}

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
      await openList(hostOf($))

      return {}
    }

    return { text: plainText(await runGroups(hostOf($), e.args)), isTextDisplayOnly: true as const }
  }).catch(() => ({
    text: 'Session Groups could not run that command. Nothing was changed.',
    isTextDisplayOnly: true as const,
  }))

  on('ui.render', { component: 'AbovePrompt' }, ($, e, next) => {
    const blocks = listBlocks(e)
    if (!blocks || e.surface !== 'terminal') return next(e)

    return drawBlocks($.ui.resolve(e), blocks)
  })
  on('ui.key', { component: 'Prompt' }, ($, e, next) => listKey(hostOf($), e, next))
  on('prompt.edit', ($, e, next) => listEdit(hostOf($), e, next))
  on('prompt.change', ($, e, next) => listChange(hostOf($), e, next))
}
