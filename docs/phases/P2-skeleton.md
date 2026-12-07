# P2: Skeleton and sensors

**Status:** 🟡 Awaiting sign-off · **Branch:** `phase/P2-skeleton`

## Goal
An empty but valid plugin with every computational sensor running, so all later code is checked from its first line.

## Read first
[CLAUDE.md](../../CLAUDE.md) (layout) · [HARNESS.md](../HARNESS.md) §1–2 · [SPEC.md](../SPEC.md) §5 · PLATFORM-FACTS F-16, F-19, F-20, plus everything verified in P1

## Tasks
1. [x] `.claude-plugin/plugin.json`: `name`, `displayName`, `version` `0.0.1`, `description`, `author` (Q-3), `homepage`, `repository`, `license`, `keywords`, `types`, `userConfig.marker_style` (R-SET-1)
2. [x] `hooks/hooks.json` → `{ "modules": ["./register.tsx"] }`; `hooks/register.tsx` registering nothing yet
3. [x] Folder skeleton per SPEC §5 with a one-line README in each explaining its responsibility and allowed dependencies. CLAUDE.md layout aligned with SPEC §5: `hooks/labels/` removed (D-33), `hooks/commands/` added
4. [x] `types/index.d.ts` state contract (empty interface for now)
5. [x] `tsconfig.json` extending the generated one, with `"strict": true` (and `noImplicitAny`, which `strict` includes). TypeScript from `package.json`, no lockfile (D-35)
6. [x] S-4 `scripts/check-boundaries.sh`. Every failure message states the rule, why it exists, and how to fix it. Rules:
   - only `hooks/sessions/` may name `projects/` or `.jsonl` paths
   - no `fetch`, `http`, `WebSocket`, or network APIs anywhere
   - no `$.fs.write`/`remove`/`rename` outside `hooks/store/`
   - `hooks/rules/` imports nothing from other `hooks/` folders
   - no `/Users/`, `/home/`, email addresses or token-like strings in tracked files
   - no `any` outside `tests/`: rejects `as any`, `: any`, `<any>` and `any[]`. Message for the agent: *"`any` turns off type checking (sensor S-2). Use the type exported by `claude-code`: `EngineInterface` for `$`, the event's input type for `e` (e.g. `CommandRunInput`), the call's result type (e.g. `UiOpenResult`). Look it up in `.claude-plugin/types/claude-code/index.d.ts`. If no type fits, use `unknown` and narrow it."*
7. [x] One trivial test so S-3 runs, plus a UI smoke test that mounts a drawn tree on the terminal surface: an element the engine refuses (e.g. a `Button` without `key`, F-63) passes S-1 and S-2 and fails only here. Done in `tests/skeleton.test.ts` and `tests/ui-smoke.test.tsx`; break checked: a plugin hook drawing a Button with no address passed S-1 and S-2 and failed only the smoke test (F-74, F-75)
8. [x] Pre-commit hook (`scripts/git-hooks/pre-commit`, installed with `git config core.hooksPath scripts/git-hooks`) running S-1 to S-4 through `scripts/sensors.sh`, which CI runs too. The brief first said `scripts/pre-commit`, but git looks for the hook inside the `core.hooksPath` folder
9. [x] CI workflow running S-1 to S-4 (verify how to install Claude Code in CI; record as a fact). Written: `.github/workflows/sensors.yml` runs `scripts/sensors.sh`; install via npm, pinned (F-78); S-2 skipped in CI, S-1's type check stands in (D-36, Proposed). First run green on ubuntu-latest, 2026-12-07 (Actions run 47810331190)
10. [x] Deliberate-break check: break each S-4 rule once, confirm it fails with a helpful message, revert. Done 2026-12-07: each of S4-1 to S4-6 failed with its message; variants (`$.http.fetch`, a URL, `$.fs.copy`, `<any>`, `any[]`, `../../hooks/…` and `export … from` in rules) failed too; allowed cases passed (rules importing `types/` and `./`, `.jsonl` in `hooks/sessions/`, writes in `hooks/store/`, `any` in `tests/`, words like `company`). After the S-9 review, 12 more bypasses it found were added, broken on purpose and caught (HARNESS.md §5)
11. [x] Q-4: commit signing set up by owner (D-34, 2026-12-06)

## Out of scope
Any feature logic.

## Guides
HARNESS.md; generated API types.

## Sensors
S-1 to S-4 (installed here); S-9 review of the branch.

## Exit criteria
- [ ] `claude plugin validate .`, `npx tsc -p .`, `claude plugin test .`, `sh scripts/check-boundaries.sh` all pass
- [x] Deliberate-break check done for every S-4 rule
- [x] Plugin loads in a real session with `claude --plugin-dir .` and does nothing visible (owner, 2026-12-06: only Claude Code's own folder-trust prompt showed; `register.tsx` unchanged since)
- [ ] Audit entry signed off

## Parked
- **Icon** (`ICON_MISSING` warning from S-1): P5. The directory takes the icon only on the first save or submission (F-40), so it must be final before then.
- **README is out of date:** it still says "design phase (P0)" and describes `/resume` labels, dropped by D-33; it also lacks the install line `validate` asks for. Rewrite in P5 (or earlier if the owner asks).
- **`$.process` in S-4?** A spawned process could reach the network or write files, which S4-2 and S4-3 can't see. SPEC doesn't need processes. Proposal for the owner: add a rule "no `$.process` anywhere" (would be a new decision).
- **Plugin in a subfolder?** The plugin is the repo root, so `docs/`, `CLAUDE.md`, `scripts/`, `tests/` and `package.json` ship with it, and S-1 warns that a root `CLAUDE.md` is not loaded as plugin context (F-70). Moving the plugin into a subfolder would keep the published plugin lean, but the folder can't change after submission (F-34). Owner to decide before P5.

## Notes for next session

**State (2026-12-07): all 11 tasks done; awaiting the owner's sign-off of [A-003](../audit/AUDIT-LOG.md).** Branch `phase/P2-skeleton` is on GitHub; CI is green. Not merged into `main` yet.

**Before sign-off (owner):**
1. **Signature not verified on GitHub.** Commits are signed and verify locally, but GitHub's API reports `verified: false, reason: unknown_key`. Likely the key was added as an *Authentication* key, not a *Signing* key: check github.com/settings/keys → "Signing keys". Then check again with `gh api repos/moiam/session-groups/commits/phase/P2-skeleton --jq .commit.verification`.
2. **D-36 is `Proposed`.** It is already implemented (`scripts/sensors.sh`); if the owner rejects it, CI has no type check (or another way must be found).
3. Then: owner approves A-003 → tick the last exit criterion, set P2 ✅ in WORKFLOW.md and this brief, merge into `main` (ask before pushing), start P3.

**How the checks work now:** `sh scripts/sensors.sh` runs S-1 to S-4; the pre-commit hook and CI call it. Setup per clone is in CLAUDE.md "Checks". S-1 also fails on type errors `validate` only warns about (D-36). The hook refuses to run with unstaged changes: stage everything, or `git stash --keep-index`.

**Surprises worth remembering:** `validate` type-checks but only warns (F-77); a Button gets its address from a one-string child, so F-63 only bites with element children (F-74); `npx tsc` with no local TypeScript would fetch an unrelated package named `tsc`, hence `package.json` (D-35); `claude --plugin-dir` needs its path (F-73).

**Carried forward:** `/groups` name clash (F-67) can only be checked when a phase registers the command.
