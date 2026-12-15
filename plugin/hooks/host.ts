// What the plugin asks of Claude Code, as plain functions. Only register.tsx
// touches the engine object a hook receives: it makes a Host from it, and the
// rest of the plugin works with that. The directory lists a mod's calls from
// the file that declares its hooks, so every one of them is written there.
//
// The names follow the engine's own. Types only: nothing here runs.

import type { PromptBox, PromptDecoration, SessionLoadResult } from 'claude-code'

import type { SessionHost } from './sessions/read'
import type { StoreHost } from './store/store'

export interface Host extends SessionHost, StoreHost {
  clock: {
    now: () => Promise<number>
    sleep: (ms: number) => Promise<void>
  }
  prompt: {
    fill: (box: { text: string }) => Promise<unknown>
    paint: (paint: { text: string; decorations: PromptDecoration[] }) => Promise<unknown>
    read: () => Promise<PromptBox>
  }
  session: {
    cwd: () => Promise<string>
    id: () => Promise<string>
    info: () => Promise<{ transcriptPath: string }>
    load: (session: { id: string }) => Promise<SessionLoadResult>
  }
  ui: {
    ask: (question: string, options: { options: string[]; header: string }) => Promise<string>
    /** Draws the band again. */
    redraw: () => void
    toast: (text: string) => void
  }
}
