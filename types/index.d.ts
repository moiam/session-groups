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
  /**
   * True when no record held a `cwd` and `folder` was guessed from the project
   * folder name, lossily. Folder rules don't match a guess (R-RULE-6).
   */
  folderIsGuess?: true
  /** `gitBranch` of the first record that has one; absent when none does. */
  branch?: string
  /** The last custom title, else the last AI title, else the first 8 characters of the ID. */
  title: string
  /** The file's modification time, milliseconds since the epoch. */
  lastActiveMs: number
}

/** `/color`'s eight colors, in palette order (R-CLR-1, F-62). */
export type GroupColor = 'blue' | 'orange' | 'green' | 'pink' | 'cyan' | 'yellow' | 'purple' | 'red'

/** What a rule looks at (R-RULE-1). */
export type RuleKind = 'folder' | 'branch' | 'name'

/** One rule: a glob over the session's folder, branch or title (R-RULE-1, R-RULE-2). */
export interface Rule {
  kind: RuleKind
  pattern: string
}

/**
 * A group (R-GRP-1). Its position is its index in the list of groups, which
 * sets display order and rule priority (R-GRP-2). `id` never changes, so a
 * rename keeps the chats assigned to it by hand.
 */
export interface Group {
  id: string
  name: string
  color: GroupColor
  rules: Rule[]
}

/** Chats assigned by hand: session ID → group ID (R-RULE-8, D-32). */
export type Assignments = Readonly<Record<string, string>>

export interface SessionGroupsState {}

declare module 'claude-code' {
  interface PluginState {
    'session-groups': SessionGroupsState
  }
}
