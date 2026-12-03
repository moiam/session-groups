# Audit Trail

The record of how Session Groups was designed and built: what was checked, what was decided, by whom, and on what evidence. **The repository owner owns this record** and signs off every entry.

| File | Purpose |
|---|---|
| [AUDIT-LOG.md](AUDIT-LOG.md) | One entry per working session or phase gate, oldest first. Only added to, never rewritten. |
| [TEMPLATE.md](TEMPLATE.md) | Copy to start a new entry. |

## Rules
1. **Add, don't rewrite.** Corrections go in a new entry that references the old one.
2. **Say who decided:** *Owner*, *Delegated* (to Claude), or *Proposed* (see [DECISIONS.md](../DECISIONS.md)).
3. **Say how it was checked.** Findings name their evidence so they can be repeated.
4. **Record disagreements.** When the owner overrides Claude's recommendation, or the reverse, both positions are written down.
5. **No private data:** `~` instead of home paths; no real session IDs, transcript text, emails, tokens, or the owner's other project names.
6. **Claude drafts, the owner signs.** Claude may draft an entry with `Sign-off: Pending`. Only the owner changes it to `Approved` (ideally in a signed commit).
7. **A phase closes only** when its entry is approved.

## Checking the trail
```sh
git log --format='%h %ad %an %s' --date=short   # who changed what, when
git log --grep='Co-Authored-By: Claude'         # AI-assisted commits
git log -p -- docs/DECISIONS.md                 # how decisions evolved
git log --show-signature                        # signed commits (after Q-4)
```
