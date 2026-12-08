// Synthetic data for the /groups list (P4): three groups (blue, the soft
// default, red and empty), twelve chats of this project in Backend, two of
// another project in Web, two Ungrouped. Used by the list tests and the
// approved snapshots (S-7). Invented: nothing comes from a real ~/.claude.

import type { ListData } from '../../hooks/ui/model'
import type { Group, Session } from '../../types'
import { HOME } from './plugin'

export const NOW = Date.UTC(2026, 11, 8, 12)
export const HOUR = 3600 * 1000

export function chat(id: string, title: string, hoursAgo: number, over: Partial<Session> = {}): Session {
  return { id, project: '-work-api', folder: `${HOME}/work/api`, branch: 'main', title, lastActiveMs: NOW - hoursAgo * HOUR, ...over }
}

export const backend: Group = { id: 'g1', name: 'Backend', color: 'blue', rules: [{ kind: 'branch', pattern: 'main' }] }
export const web: Group = { id: 'g2', name: 'Web', color: 'default', rules: [{ kind: 'folder', pattern: '~/work/web*' }] }
export const empty: Group = { id: 'g3', name: 'Empty', color: 'red', rules: [] }

/** Twelve Backend chats (numbers run 1–9, 0), two Web chats in another project, two Ungrouped. */
export const SESSIONS: Session[] = [
  chat('cur', 'Current chat', 0),
  ...Array.from({ length: 11 }, (_, i) => chat(`b${i + 1}`, `Backend chat ${i + 1}`, i + 1)),
  chat('w1', 'Landing page', 2, { project: '-work-web', folder: `${HOME}/work/web`, branch: 'design' }),
  chat('w2', 'Pricing table', 30, { project: '-work-web', folder: `${HOME}/work/web`, branch: undefined }),
  chat('u1', 'Loose notes', 50, { branch: 'notes' }),
  chat('u2', 'Old idea', 24 * 40, { branch: 'idea' }),
]

export function data(over: Partial<ListData> = {}): ListData {
  return {
    sessions: SESSIONS,
    groups: [backend, web, empty],
    assignments: {},
    home: HOME,
    currentId: 'cur',
    currentProject: '-work-api',
    currentFolder: `${HOME}/work/api`,
    backId: undefined,
    now: NOW,
    markerStyle: 'symbols',
    ...over,
  }
}

