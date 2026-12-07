// State contract: the type of every value Session Groups keeps in $.state,
// and the plain domain types its parts pass to each other (SPEC §5).

/**
 * One session as the list shows it: metadata only (R-SES-2, R-SES-3).
 * Read by hooks/sessions/, matched by hooks/rules/.
 */
export interface Session {
  /** The session ID, as `claude --resume` takes it. */
  id: string
  /** The working folder: `cwd` of the first record that has one, else decoded from the project folder name. */
  folder: string
  /** `gitBranch` of the first record that has one; absent when none does. */
  branch?: string
  /** The last custom title, else the last AI title, else the first 8 characters of the ID. */
  title: string
  /** The file's modification time, milliseconds since the epoch. */
  lastActiveMs: number
}

export interface SessionGroupsState {}

declare module 'claude-code' {
  interface PluginState {
    'session-groups': SessionGroupsState
  }
}
