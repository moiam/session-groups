# Harness

This project applies **harness engineering** as described by Birgitta Böckeler in [*Harness engineering for coding agent users*](https://martinfowler.com/articles/exploring-gen-ai/harness-engineering.html) (martinfowler.com, 2 April 2026): the user-built outer layer around a coding agent that steers it to get things right first time and lets it correct itself before a human reviews.

The article's two axes structure everything here:
- **Guides** (feedforward) steer the agent *before* it acts. **Sensors** (feedback) let it correct itself *after*.
- **Computational** controls are deterministic and fast (tests, type checks, linters, structural checks). **Inferential** controls use a model (review instructions, LLM-as-judge) and are slower and non-deterministic.

The article warns that sensors can't catch a wrong spec ("Correctness is outside any sensor's remit if the human didn't clearly specify what they wanted"), so the spec and the owner's sign-off are part of the harness too.

## 1. Guides (feedforward)

| Guide | Type | Purpose | Phase |
|---|---|---|---|
| [CLAUDE.md](../CLAUDE.md) / [AGENTS.md](../AGENTS.md) | Inferential | Entry point, read order, hard rules | P0 |
| [WORKFLOW.md](WORKFLOW.md) + phase briefs | Inferential | What to do now, what not to do | P0 |
| [SPEC.md](SPEC.md) | Inferential | What to build; behavior described precisely enough to test | P0 |
| [DECISIONS.md](DECISIONS.md) | Inferential | Why; stops agents reopening settled choices | P0 |
| [PLATFORM-FACTS.md](PLATFORM-FACTS.md) | Inferential | What Claude Code really does, with evidence; stops memory-based guesses | P0 |
| Claude Code's generated types (`plugin/.claude-plugin/types/`) | Computational | The real API the plugin may call | P2 |
| `types/index.d.ts` state contract | Computational | Shape of every stored value | P2 |
| Folder layout with one owner per concern | Computational | Where code may live (checked by sensor S-4) | P2 |

## 2. Sensors (feedback)

Error messages from the project's own sensors are **written for the agent**: they say what rule was broken, why, and how to fix it. (The article calls this "a positive kind of prompt injection".)

| ID | Sensor | Type | Checks | When | Phase |
|---|---|---|---|---|---|
| S-1 | `claude plugin validate plugin` | Computational | Manifest, module, contract, what the engine would refuse; fails on the type errors it reports as warnings (D-36) | Pre-commit, CI | P2 |
| S-2 | `npx tsc -p .` | Computational | Types against Claude Code's API | Pre-commit, CI | P2 |
| S-3 | `claude plugin test plugin` | Computational | Unit and UI tests (terminal surface) | Pre-commit, CI | P2 |
| S-4 | `scripts/check-boundaries.sh` | Computational | Only `hooks/sessions/` reads Claude Code files; no network APIs; no writes outside plugin storage; no home paths, emails or tokens in the repo; no `any` outside `tests/`; only shipping files in `plugin/`, no system files anywhere, and `plugin/LICENSE` equal to `LICENSE` (S4-7, S4-8, D-46); only `register.tsx` touches `$`, and plainly, and only `hooks/sessions/` uses the file calls it passes on (S4-9, D-52) | Pre-commit, CI | P2 |
| S-5 | Privacy: `scripts/check-privacy.sh` + `tests/privacy.test.ts` | Computational | Reading samples full of sentinel text never puts that text in any output, stored value or log (tests named `S-5: …`); static rules: `hooks/sessions/` calls only `host.fs.list/read` and `host.env.configDir/home` (D-52), imports only its own files and `types/`, only `scan.ts` parses JSON (a test can't spy on it, F-85); no `console` in `hooks/` | Pre-commit, CI | P3 |
| S-6 | Format drift: `tests/format-drift.test.ts` | Computational | Session reader against samples of every record type it knows, plus unknown types, missing, retyped and renamed fields, reordered keys, CRLF, escapes and new nested fields (tests named `S-6: …`) | Pre-commit, CI | P3 |
| S-7 | Approved-output tests: `tests/snapshots.test.tsx` against `tests/snapshots/list.ts` | Computational | Each state of the list (opened, all closed, ↗ rows, the other-folder notice, back row, search, no results, no groups, a short band, the group picker, emoji markers) drawn through the real drawing code and compared, plain and styled, with snapshots the owner reviewed; each snapshot records `approved: 'owner YYYY-MM-DD'` or `'pending'`. The P4 gate needs none pending | Pre-commit, CI | P4 |
| S-8 | Performance check: `tests/performance.test.ts` | Computational | Prompt key answered within 50 ms p95 while the list is open (the key's decision and the band drawn again, over 1,000 sessions; the kit can't raise the key itself, F-92); list opens < 1.5 s with 1,000 sessions (tests named `S-8: …`) | Pre-commit, CI; on the owner's machine at P4 gate, P5 | P4 |
| S-9 | Review against the spec | Inferential | Claude Code `/code-review` on each phase branch, using SPEC.md and CLAUDE.md as the review criteria | Phase gate | P2 |
| S-10 | Owner walkthrough | Human | The owner tries the feature in a real session and signs off | Phase gate | P1 |

**Keep quality left:** S-1 to S-8 run before every commit (pre-commit hook) and in CI, through `scripts/sensors.sh`; S-9 and S-10 at phase gates. `sensors.sh` also requires a minimum number of passing tests named `S-5: …`, `S-6: …`, `S-7: …` and `S-8: …`, so deleting one can't switch the sensor off unnoticed.

## 3. Behavior harness

The article calls behavior "the elephant in the room": AI-written tests alone aren't trusted enough. Here:
- Behavior is specified as **numbered rules** in SPEC.md (e.g. `R-RULE-3`), and each test names the rule it checks.
- Expected outputs are **approved fixtures** (S-7) that the owner has looked at, not just generated.
- The owner walkthrough (S-10) is the final check of intent.

## 4. Steering loop

When the agent makes the same mistake twice:
1. Note it in the phase brief's *Notes for next session*.
2. Prefer a **computational** fix: a test, a type, a boundary check with an agent-readable message.
3. If that isn't possible, add or sharpen a **guide** (a CLAUDE.md rule, a spec clarification).
4. Record the change in this file's changelog below.

Signs the harness itself is weak (the article's "silent sensors"): a sensor that never fails over a whole phase gets a deliberate-break check at the next gate. Break the rule on purpose and confirm the sensor catches it.

## 5. Harness changelog

| Date | Change | Why |
|---|---|---|
| 2026-12-03 | Initial harness defined (guides G, sensors S-1…S-10) | P0 |
| 2026-12-03 | S-2 runs with `strict: true`; S-4 rejects `any` outside `tests/` | Steering loop: the P1 spike used `as any` and `$: any` where Claude Code exports real types (`UiOpenResult`, `EngineInterface`). The owner asked for a rule so production code can't do the same |
| 2026-12-07 | S-1 fails on type errors `validate` reports; in CI it stands in for S-2 (D-36). Pre-commit hook and CI both run `scripts/sensors.sh` | `validate` type-checks but only warns (F-77); CI can't lay the API types tsc needs (F-69, F-78) |
| 2026-12-07 | S-4 hardened after the S-9 review: S4-1 and S4-3 cover all code but `tests/` (not only `hooks/`, `types/`); S4-3 also catches `const { write } = $.fs` and bracket access; S4-4 also `import()` and `require()`; S4-6 also `any` as a generic argument or in a union (`Record<string, any>`, `A \| any`); S4-2 also `$['http']` and any `.fetch(`. S-1's type check parses the report as JSON and fails if it can't. The pre-commit hook refuses to run with unstaged changes | The review found each of these ways past the sensors; every one was then broken on purpose and caught |
| 2026-12-07 | S-4 installed (`scripts/check-boundaries.sh`, rules S4-1 to S4-6). Beyond the brief's wording it also counts `$.fs.copy` as a write and any `http://`/`https://` URL in code as network use | Both are ways around the rule as first written; found while writing the deliberate-break check |
| 2026-12-07 | S-5 and S-6 installed (P3). Both run in the pre-commit hook too, not only in CI as first planned; `sensors.sh` counts their passing tests by name. S-5 got a static part because the test runtime freezes `JSON` (F-85) | They are fast (well under a second), and a privacy check is worth having before every commit; counting by name guards against a silent sensor |
| 2026-12-08 | S-8 installed (P4) and run with S-1 to S-6 before every commit and in CI, not only at the gate; `sensors.sh` requires its 2 tests by name. Its key test times the plugin's own work for a key, as the kit can't raise one (F-92) | It runs in well under a second with wide margins (p95 1–2 ms against 50 ms; 0.24 s against 1.5 s), so a slow change is caught at once |
| 2026-12-08 | S-7 installed (P4) and run before every commit, not only in CI: it takes under a second. A snapshot changed on purpose goes back to `approved: 'pending'`; a second test checks every snapshot says who approved it | A drawing change is seen at once; the owner approves at the gate, not after a push |
| 2026-12-15 | S-4 gets rule S4-9: `$` stays in `register.tsx`, used plainly, and only `hooks/sessions/` uses the file calls. S5-1 checks the reader's `host` instead of `$` | The portal refused the mod for this (F-131), and no local check reports it; the portal allows 10 tries a day. Fifteen ways past the two rules were tried in a copy of the repo, and all were caught |
