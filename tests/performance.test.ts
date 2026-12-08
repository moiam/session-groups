// S-8: performance (P4 task 8, SPEC §7). Times taken with the machine's clock.
//
// R-PERF-1: a key at the prompt is answered within Claude Code's 50 ms key
// budget (F-51) at p95. The kit can't raise a key at the prompt (F-92), so
// this times what the plugin does for one: the key's decision (reduceKey)
// and the band drawn again (layout), over 1,000 sessions, 50 keys of each
// kind, and the same for a search edit (withSearch + layout).
//
// R-PERF-2: the list opens in under 1.5 s with 1,000 sessions: `/groups` run
// through the engine over 1,000 synthetic session files, and the band drawn.

import { expect, test } from 'claude-code/testing'

import { layout } from '../hooks/ui/lines'
import { initialState, reduceKey, withSearch, type Band, type ListData, type ListState } from '../hooks/ui/model'
import type { Group, Session } from '../types'
import { band, bandLines } from './fixtures/band'
import type { FakeNode } from './fixtures/fake-fs'
import { HOME, startPlugin } from './fixtures/plugin'
import { aiTitle, assistantText, jsonl, system, userText } from './fixtures/records'
import { PROJECTS } from './fixtures/sessions'

const SESSIONS = 1000
const RUNS = 50
const KEY_BUDGET_MS = 50
const OPEN_BUDGET_MS = 1500

function p95(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b)

  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1)] ?? 0
}

const GROUPS: Group[] = Array.from({ length: 9 }, (_, i) => ({
  id: `g${i + 1}`,
  name: `Group ${i + 1}`,
  color: 'blue',
  rules: [{ kind: 'branch', pattern: `branch-${i}*` }],
}))

/** 1,000 sessions in 10 projects and 10 branches: nine groups and Ungrouped. */
function bigData(): ListData {
  const now = Date.UTC(2026, 11, 8)
  const sessions: Session[] = Array.from({ length: SESSIONS }, (_, i) => ({
    id: `s${i}`,
    project: `-work-p${i % 10}`,
    folder: `${HOME}/work/p${i % 10}`,
    branch: `branch-${i % 10}-${i}`,
    title: `Synthetic chat number ${i} about topic ${i % 37}`,
    lastActiveMs: now - i * 60_000,
  }))

  return {
    sessions,
    groups: GROUPS,
    assignments: {},
    home: HOME,
    currentId: 's0',
    currentProject: '-work-p0',
    currentFolder: `${HOME}/work/p0`,
    backId: 's5',
    now,
    markerStyle: 'symbols',
  }
}

test('S-8: R-PERF-1: a key while the list is open is decided and drawn again within 50 ms at p95, over 1,000 sessions', () => {
  const data = bigData()
  const bandProps: Band = { maxRows: 40, isWorking: false }
  const report: Array<[string, number]> = []
  for (const key of ['down', 'up', 'tab', 'right', 'left', 'pagedown', 'return']) {
    let state: ListState = initialState(data)
    const times: number[] = []
    for (let i = 0; i < RUNS; i += 1) {
      const start = Date.now()
      const out = reduceKey(data, state, { key }, bandProps)
      if (out.kind === 'state') state = out.state
      state = layout(data, state, bandProps.maxRows).state
      times.push(Date.now() - start)
    }
    report.push([key, p95(times)])
  }
  // A search edit: the box's text changes, the list filters, the band is drawn again.
  let state: ListState = initialState(data)
  const times: number[] = []
  for (let i = 0; i < RUNS; i += 1) {
    const text = 'topic 1'.slice(0, (i % 7) + 1)
    const start = Date.now()
    state = withSearch(data, state, text, text.length)
    state = layout(data, state, 40).state
    times.push(Date.now() - start)
  }
  report.push(['search edit', p95(times)])
  expect(report.filter(([, ms]) => ms > KEY_BUDGET_MS)).toEqual([])
})

test('S-8: R-PERF-2: /groups opens the list over 1,000 session files in under 1.5 s', async ($, on) => {
  const tree = new Map<string, FakeNode>()
  const mtime = Date.UTC(2026, 11, 8)
  for (let i = 0; i < SESSIONS; i += 1) {
    const id = `5e55${i.toString(16).padStart(4, '0')}-0000-4000-8000-000000000000`
    const where = { sessionId: id, cwd: `/synthetic/work/p${i % 10}`, gitBranch: `branch-${i % 10}-${i}` }
    // About 20 KiB each, the title near the end, as in a short real chat.
    const records = [userText(where), ...Array.from({ length: 16 }, () => assistantText(where, 'x'.repeat(1200))), system(where), aiTitle(id, `Synthetic chat ${i}`)]
    tree.set(`${PROJECTS}/-synthetic-work-p${i % 10}/${id}.jsonl`, { kind: 'file', text: jsonl(records), mtimeMs: mtime - i * 60_000 })
  }
  const p = await startPlugin($, on, { tree, store: { config: { version: 1, nextId: 10, groups: GROUPS, assignments: {} } } })

  const start = Date.now()
  await p.run('')
  const ui = await $.ui.mount(band(40))
  const shown = bandLines(await ui.drawn())
  const ms = Date.now() - start
  await ui.unmount()

  expect(shown.filter((l) => /[▾▸]/.test(l)).length).toBe(10)
  expect([ms < OPEN_BUDGET_MS, ms]).toEqual([true, ms])
})
