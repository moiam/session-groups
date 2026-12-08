// State contract: the type of every value Session Groups keeps in $.state,
// and the plain domain types its parts pass to each other (SPEC §5).

/**
 * One session as the list shows it: metadata only (R-SES-2, R-SES-3).
 * Read by hooks/sessions/, matched by hooks/rules/.
 */
export interface Session {
  /** The session ID, as `claude --resume` takes it. */
  id: string
  /**
   * Which project the session is saved under, as Claude Code names it (an
   * opaque name; only hooks/sessions/ knows what it stands for).
   * `$.session.load` resumes only sessions of the current project (F-64).
   */
  project: string
  /** The working folder: `cwd` of the first record that has one, else decoded from the project folder name. */
  folder: string
  /**
   * True when no record held a `cwd` and `folder` was guessed from the project
   * folder name, lossily. Folder rules don't match a guess (R-RULE-6).
   */
  folderIsGuess?: true
  /** `gitBranch` of the first record that has one; absent when none does, or when it is `HEAD`: no branch name (F-96). */
  branch?: string
  /** The last custom title, else the last AI title, else the first 8 characters of the ID. */
  title: string
  /** True when the chat has no title yet and `title` is its ID's start: the list shows "Untitled" (owner, 2026-12-08). */
  isUntitled?: true
  /** The file's modification time, milliseconds since the epoch. */
  lastActiveMs: number
}

/** `default` (soft, the color of a new group, D-38), then `/color`'s eight colors in palette order (R-CLR-1, F-62). */
export type GroupColor = 'default' | 'blue' | 'orange' | 'green' | 'pink' | 'cyan' | 'yellow' | 'purple' | 'red'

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

/** The chat to return to with `/groups back` (R-PNL-11). */
export interface BackPointer {
  sessionId: string
}

/**
 * Everything the plugin keeps in `$.store`, under one key so a change is one
 * versioned write (F-79, F-86, D-37). Collapse state is never stored (R-PNL-5).
 * `$.store` holds untyped JSON, so hooks/store/ checks this shape on every read.
 */
export interface StoredConfig {
  /** Shape version; a store written by a newer plugin is never overwritten. */
  version: 1
  /** The number in the next group's ID (`g<n>`), so IDs are never reused. */
  nextId: number
  /** In position order (R-GRP-2). */
  groups: Group[]
  assignments: Record<string, string>
  back?: BackPointer
}

export interface SessionGroupsState {}

declare module 'claude-code' {
  interface PluginState {
    'session-groups': SessionGroupsState
  }
}
