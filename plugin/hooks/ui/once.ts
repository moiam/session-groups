// One action at a time (S-9 review): a key the list turns into an action
// (resume, assign, recolor, rename, delete, create) waits on engine calls, and
// a second key before it ends would act on the same state again (a second
// load, a second create refused as taken). listKey drops keys meanwhile. Pure.

export interface OneAtATime {
  /** Runs `action` unless one is running; `false` when it was dropped. */
  run: (action: () => Promise<void>) => Promise<boolean>
  /** Whether an action is running now. */
  isBusy: () => boolean
}

export function oneAtATime(): OneAtATime {
  let running = false

  return {
    run: async (action) => {
      if (running) return false
      running = true
      try {
        await action()
      } finally {
        running = false
      }

      return true
    },
    isBusy: () => running,
  }
}
