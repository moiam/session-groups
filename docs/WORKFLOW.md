# Workflow: the build path

How Session Groups goes from idea to directory submission. Each phase has a **brief** that a fresh chat can execute without earlier chat history, and ends at a **gate** the owner signs off.

## Status

| Phase | Name | Brief | Status |
|---|---|---|---|
| P0 | Foundations and harness | [P0](phases/P0-foundations.md) | ✅ Closed 2026-12-03 |
| P1 | Spike: verify the platform | [P1](phases/P1-spike.md) | ✅ Closed 2026-12-06 |
| P2 | Skeleton and sensors | [P2](phases/P2-skeleton.md) | ✅ Closed 2026-12-07 |
| P3 | Domain: sessions, rules, store | [P3](phases/P3-domain.md) | ✅ Closed 2026-12-08 |
| P4 | Experience: panel and labels | [P4](phases/P4-experience.md) | ✅ Closed 2026-12-08 |
| P5 | Hardening and submission | [P5](phases/P5-submission.md) | 🔵 In progress |

Legend: ⚪ not started · 🔵 in progress · 🟡 awaiting sign-off · ✅ closed · ⛔ blocked

**Update this table in the same commit that changes a phase's status.**

## Why this order

1. **P0** writes down what we know, so no chat has to rebuild it.
2. **P1** tests the riskiest unknowns with throwaway code *before* any real code depends on them. A failed check changes the spec, not finished work.
3. **P2** installs the sensors (checks) before features exist, so every later change is checked from its first line.
4. **P3** builds the logic without UI, where tests are cheap and deterministic.
5. **P4** adds what the user sees on top of tested logic.
6. **P5** hardens, documents and submits.

## Phase lifecycle

```
brief ready → in progress → exit criteria met → audit entry (Pending) → owner sign-off → closed
                    │                                                        │
                    └── a finding contradicts the spec ──► stop, propose a decision (Proposed) ──► owner
```

- A phase starts only when the previous one is ✅, unless the owner says otherwise in DECISIONS.md.
- Each phase brief has the same sections: **Goal, Read first, Tasks, Out of scope, Guides, Sensors, Exit criteria, Parked, Notes for next session.**
- Exit criteria are checkable: a command, a test, or a named owner action.

## Working in a chat

**Start:** follow the read order in [CLAUDE.md](../CLAUDE.md). State in your first reply which phase and task you are on.

**During:**
- One task at a time, in the order the brief lists, unless the brief says they are independent.
- Run the sensors after each change (from P2).
- A new platform fact → add it to [PLATFORM-FACTS.md](PLATFORM-FACTS.md) with its evidence.
- Something out of scope → *Parked* in the brief. Don't do it.

**End:** follow the end-of-session protocol in CLAUDE.md.

## Commits and branches

- `main` holds only work that passed sensors. Each phase is done on a branch `phase/P<n>-<name>` and merged after its gate.
- Commit messages: imperative summary line, a body explaining *why*, the phase in brackets: `[P3] Add first-match rule evaluation`.
- Commit template: `git config commit.template .gitmessage`.
- Authorship and trailers: [AUTHORS.md](../AUTHORS.md).
- Tags: `session-groups--v<version>` at release (the name `claude plugin tag` gives, F-118). Check with `claude plugin tag --dry-run plugin`, then create it signed with `git tag -s` (D-34): the tool's own tag is unsigned (F-120).

## Handoff between chats

The phase brief's *Notes for next session* is the handoff. Write it as if for someone who wasn't there: what was done, what's half done, the exact next step, anything surprising. Never "as discussed".
