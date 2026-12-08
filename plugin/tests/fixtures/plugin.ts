// Starts the plugin under `claude plugin test` with everything beneath it
// answered from memory: the synthetic config folder (fake-fs), the store and
// the environment and the clock (the kit's `mock`), the session (its ID,
// folder, transcript and loads), the prompt box, and the delete dialog.
// Then `/groups <args>` runs through the engine as a person's would.

import type { CommandSpec, On } from 'claude-code'
import { mock, type Engine, type MockClock } from 'claude-code/testing'

import { serveFakeFs, type FakeFs, type FakeTree } from './fake-fs'
import { API, CONFIG_ROOT, PROJECTS } from './sessions'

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
  clock: MockClock
  /** Every `$.session.load` the plugin asked for, by id. */
  loads: string[]
  /** The prompt box as the plugin last left it ($.prompt.fill). */
  box: { text: string; cursor: number }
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
  /** Where the chat stands (`$.session.cwd()`); its transcript is under the matching project. */
  cwd?: { dir: string; cwd: string }
  /** How `$.session.load` is refused: rejects as under a turn (the default), or skips with a reason (F-92). */
  load?: 'rejects' | { skip: string }
  /** The clock's time at the start. */
  now?: number
  /** `$.session.info()` gives no transcript path, so the chat's project is unknown. */
  noTranscript?: true
}

export async function startPlugin($: Engine, on: On, options: StartOptions): Promise<Started> {
  const started: Omit<Started, 'run' | 'fs' | 'clock'> = { answers: [], registered: [], asked: [], toasts: [], loads: [], box: { text: '', cursor: 0 } }
  mock.store(on, options.store ?? {})
  mock.env(on, { HOME, CLAUDE_CONFIG_DIR: CONFIG_ROOT })
  const clock = mock.clock(on, { now: options.now ?? Date.UTC(2026, 10, 21, 12) })
  const fs = serveFakeFs(on, options.tree)
  const where = options.cwd ?? API
  const sessionId = options.sessionId ?? 'chat-current'
  on('session.id', () => ({ value: sessionId }))
  on('session.cwd', () => ({ value: where.cwd }))
  on('session.info', () => ({ value: { transcriptPath: options.noTranscript ? '' : `${PROJECTS}/${where.dir}/${sessionId}.jsonl`, platform: 'darwin' } }) as never)
  // A load can't succeed under the kit: a hook may answer only the { id }
  // next() gave, and nothing beneath answers it (F-92). So every load here is
  // recorded and then refused, by a throw (as under a turn) or a { skip }.
  on('session.load', (_, e) => {
    started.loads.push(e.id ?? '')
    const how = options.load ?? 'rejects'
    if (how === 'rejects') throw new Error('session.load: a turn is running')

    return { skip: how.skip }
  })
  on('prompt.fill', (_, e) => {
    started.box = { text: e.text, cursor: e.text.length }

    return { isFilled: true }
  })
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

  return Object.assign(started, { run, fs, clock })
}
