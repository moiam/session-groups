// Starts the plugin under `claude plugin test` with everything beneath it
// answered from memory: the synthetic config folder (fake-fs), the store and
// the environment (the kit's `mock`), the session ID, and the delete dialog.
// Then `/groups <args>` runs through the engine as a person's would.

import type { CommandSpec, On } from 'claude-code'
import { mock, type Engine } from 'claude-code/testing'

import { serveFakeFs, type FakeFs, type FakeTree } from './fake-fs'
import { CONFIG_ROOT } from './sessions'

export const HOME = '/synthetic/home'

export interface Started {
  /** The text `/groups <args>` shows the person: its markdown escapes undone, as a renderer does. */
  run: (args: string) => Promise<string>
  /** Every full answer of `/groups` (text and flags). */
  answers: Array<{ text?: string; isTextDisplayOnly?: true }>
  /** Every command the plugin registered. */
  registered: CommandSpec[]
  /** Every question the plugin asked, in order. */
  asked: string[]
  /** Every toast the plugin showed. */
  toasts: string[]
  fs: FakeFs
}

export interface StartOptions {
  tree: FakeTree
  /** The chat the command runs in. */
  sessionId?: string
  store?: Readonly<Record<string, unknown>>
  /** The label picked in the delete dialog; `undefined` dismisses it. */
  answer?: () => string | undefined | Promise<string | undefined>
  /** Refuse the registration of /groups, as for a name already taken. */
  refuseRegistration?: boolean
}

export async function startPlugin($: Engine, on: On, options: StartOptions): Promise<Started> {
  const started: Omit<Started, 'run' | 'fs'> = { answers: [], registered: [], asked: [], toasts: [] }
  mock.store(on, options.store ?? {})
  mock.env(on, { HOME, CLAUDE_CONFIG_DIR: CONFIG_ROOT })
  const fs = serveFakeFs(on, options.tree)
  on('session.id', () => ({ value: options.sessionId ?? 'chat-current' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', (_, e) => {
    if (options.refuseRegistration) return { deny: `/${e.name} is taken` }
    started.registered.push(e)

    return { value: { command: e.name } }
  })
  on('ui.toast', (_, e) => {
    started.toasts.push(e.text)

    return { value: undefined }
  })
  on('tool.call', { tool: 'AskUserQuestion' }, async (_, e) => {
    const questions = (e as unknown as { questions: Array<{ question: string }> }).questions
    const question = questions[0]?.question ?? ''
    started.asked.push(question)
    const label = await options.answer?.()
    if (label === undefined) return { deny: 'dismissed' }

    return { result: { questions, answers: { [question]: label } } } as never
  })
  await $.session.start({ cwd: '/synthetic/work/api', surface: 'terminal', isInteractive: true })

  const run = async (args: string): Promise<string> => {
    // As the person typing it at the prompt, in a 120-column terminal.
    const answer = await $.command.run({ command: 'groups', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } })
    started.answers.push(answer)

    return (answer.text ?? '').replace(/\\(.)/g, '$1')
  }

  return { ...started, run, fs }
}
