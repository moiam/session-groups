// How a chat is named to the person (pure): its title, or "Untitled" while it
// has none (owner, 2026-12-08), rather than the start of its ID.

import type { Session } from '../../types'

/** What the list and the messages call a chat with no title yet. */
export const UNTITLED = 'Untitled'

/** The title the person reads, and the list searches: "Untitled" for a chat without one. */
export function shownTitle(s: Session): string {
  return s.isUntitled ? UNTITLED : s.title
}
