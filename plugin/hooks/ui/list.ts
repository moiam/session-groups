// The /groups list while it is open (SPEC §4.5): the glue between Claude
// Code's events and the pure decisions in model.ts. It keeps the open list's
// state, reads what the list shows when it opens, and carries out what a key
// decided: redraw, close and clear the search, or resume (R-PNL-1 to R-PNL-11).
//
// The state lives in this module only: a reload or a closed list forgets it,
// and nothing of it is stored but the way back (R-PNL-5, R-PNL-11, D-37).
//
// Plain functions only: validate refuses `$` handed to a method
// (`list.open($)`), so register.tsx calls these and they keep the state here.

import type { EngineInterface, PromptChangeInput, PromptDecoration, PromptEditInput, PromptEditResult, RenderElement, RenderInput, UiKeyInput, UiKeyResult } from 'claude-code'

import type { GroupColor, Session } from '../../types'
import { claudeConfigDir, projectOfTranscript, readSessions } from '../sessions/read'
import { resumeInstruction } from '../sessions/resume'
import { shownTitle } from '../sessions/title'
import { addGroupWith, assignAll, deleteGroupById, MAX_NAME_LENGTH, recolorGroupById, renameGroupById, setBack } from '../store/config'
import { readConfig, updateConfig } from '../store/store'
import { drawBlocks } from './draw'
import { layout, SEARCH_COLOR } from './lines'
import { oneAtATime } from './once'
import { afterAssign, afterDelete, afterGroupEdit, afterRefusal, BUSY_TEXT, resumedText, initialState, LOAD_FAILED_TEXT, quote, reduceKey, resumePlan, withSearch, type Band, type ListData, type ListState, type MarkerStyle, type Notice } from './model'

type Next<I, R> = (e: I) => Promise<R>

/** Keys that only move the caret: after Claude Code moves it, the field's caret follows (F-58). */
const CARET_KEYS: ReadonlySet<string> = new Set(['left', 'right', 'home', 'end'])

let open: { data: ListData; state: ListState } | undefined
let markerStyle: MarkerStyle = 'symbols'
/** What the band last said: its height, whether a turn runs, whether a survey holds it. */
let band: Band & { hasSurvey: boolean } = { maxRows: 12, isWorking: false, hasSurvey: false }
export const NEWER_LIST_TEXT = 'Your groups were saved by a newer version of Session Groups; update the plugin to see them.'
/** The list's actions, one at a time (S-9 review). */
const actions = oneAtATime()

/** The search text painted in the prompt box while the list is open (R-PNL-9). */
export function searchPaint(text: string): PromptDecoration[] {
  return text === '' ? [] : [{ start: 0, end: text.length, bold: true, color: SEARCH_COLOR }]
}

/** The current chat's project, from its transcript's place; `undefined` when unknown. */
async function currentProject($: EngineInterface): Promise<string | undefined> {
  try {
    return projectOfTranscript((await $.session.info()).transcriptPath)
  } catch {
    return undefined
  }
}

function redraw($: EngineInterface): void {
  $.ui.invalidate('ui.render')
}

function show($: EngineInterface, state: ListState): void {
  if (!open) return
  open.state = state
  redraw($)
}

function notice($: EngineInterface, n: Notice): void {
  if (open) show($, { ...open.state, notice: n })
}

async function load($: EngineInterface): Promise<{ data: ListData; isNewer: boolean }> {
  const { config, isNewer } = await readConfig($)
  const dir = await claudeConfigDir($)
  const sessions = dir === undefined ? [] : await readSessions($, dir)

  const data: ListData = {
    sessions,
    groups: config.groups,
    assignments: config.assignments,
    home: await $.env.get('HOME'),
    currentId: await $.session.id(),
    currentProject: await currentProject($),
    currentFolder: await $.session.cwd(),
    backId: config.back?.sessionId,
    now: await $.clock.now(),
    markerStyle,
  }

  return { data, isNewer }
}

/** Closes the list and clears the search from the prompt box (R-PNL-4, R-PNL-9). */
export async function closeList($: EngineInterface): Promise<void> {
  open = undefined
  redraw($)
  // No box to clear (a dialog holds it): nothing was searched there.
  await fillBox($, '')
}

/** Resumes a chat in place (R-PNL-6), or says in the list why not (R-PNL-7, R-PNL-8). */
async function resume($: EngineInterface, id: string, session: Session | undefined): Promise<void> {
  if (!open) return
  const { data } = open
  const plan = resumePlan(data, id, session, band, resumeInstruction)
  if (plan.kind === 'close') return closeList($)
  if (plan.kind === 'notice') return notice($, plan.notice)

  let result: Awaited<ReturnType<EngineInterface['session']['load']>>
  try {
    result = await $.session.load({ id: plan.id })
  } catch {
    // Refused with nothing changed: under a turn or a dialog (F-12).
    return notice($, { tone: 'warning', text: band.isWorking ? BUSY_TEXT : LOAD_FAILED_TEXT })
  }
  if (result.skip !== undefined) return notice($, { tone: 'warning', text: `Not resumed: ${result.skip}` })

  const from = data.sessions.find((s) => s.id === data.currentId)
  await closeList($)
  // The way back (R-PNL-11): the chat just left, for the back row and /groups back.
  const saved = await updateConfig($, (c) => setBack(c, data.currentId))
  $.ui.toast(resumedText(`Resumed ${quote(session ? shownTitle(session) : id.slice(0, 8))}.`, from, !('error' in saved)))
}

/** What the picker or a rename from the list says when a store change was refused (D-42, D-45). */
export function refusedText(error: string, name: string | undefined, context: 'create' | 'rename'): string {
  switch (error) {
    case 'no-such-group':
      return 'That group was deleted in another chat meanwhile; nothing was changed.'
    case 'name-taken':
      return context === 'create' ? `There is already a group called ${quote(name ?? '')}: pick it above, or type another name.` : `There is already a group called ${quote(name ?? '')}: type another name.`
    case 'name-too-long':
      return `Group names are at most ${MAX_NAME_LENGTH} characters.`
    case 'name-bad-character':
      return 'Group names can’t hold tabs or line breaks.'
    case 'name-empty':
      return 'Type a name for the group first.'
    case 'newer-store':
      return 'Your groups were saved by a newer version of Session Groups; update the plugin to change them. Nothing was changed.'
    case 'store-full':
      return 'Your groups are too big to save (Claude Code keeps at most 4 MiB for a plugin); nothing was changed.'
    default:
      return 'Your groups were busy in another chat; nothing was changed. Try again.'
  }
}

/**
 * Puts chats in a group by hand, hands them back to the rules, or makes a
 * group for them, from the picker (R-RULE-8, D-41, D-42). The prompt box gets
 * the search back once a new group's name is done with.
 */
async function assignFromList($: EngineInterface, sessionIds: readonly string[], target: { groupId: string | undefined } | { name: string }): Promise<void> {
  if (!open) return
  const result = await updateConfig($, (c) => ('name' in target ? addGroupWith(c, target.name, sessionIds) : assignAll(c, sessionIds, target.groupId)))
  if (!open) return
  const naming = open.state.picker?.naming
  if ('error' in result) {
    // Naming stays open on a name it refused, to fix it; anything else closes
    // the picker, and the box gets the search back (S-9 review).
    const keepNaming = 'name' in target && result.error.startsWith('name-')
    const refused = afterRefusal(open.state, keepNaming, { tone: 'warning', text: refusedText(result.error, 'name' in target ? target.name : undefined, 'create') })
    show($, refused.state)
    if (refused.fill !== undefined) await fillBox($, refused.fill)

    return
  }
  const groupId = 'name' in target ? result.config.groups[result.config.groups.length - 1]?.id : target.groupId
  const next = afterAssign({ ...open.data, assignments: result.config.assignments, groups: result.config.groups }, open.state, sessionIds, groupId)
  open = { data: next.data, state: next.state }
  redraw($)
  if (naming) await fillBox($, naming.search)
}

/** Gives a group another color or name from its header (D-45), by ID; a refused name stays open to fix. */
async function editFromList($: EngineInterface, change: { kind: 'recolor'; groupId: string; color: GroupColor } | { kind: 'rename'; groupId: string; name: string }): Promise<void> {
  if (!open) return
  const result = await updateConfig($, (c) => (change.kind === 'recolor' ? recolorGroupById(c, change.groupId, change.color) : renameGroupById(c, change.groupId, change.name)))
  if (!open) return
  const edit = open.state.groupEdit
  if ('error' in result) {
    const keep = change.kind === 'rename' && result.error.startsWith('name-')
    const refused = afterRefusal(open.state, keep, { tone: 'warning', text: refusedText(result.error, change.kind === 'rename' ? change.name : undefined, 'rename') })
    show($, refused.state)
    if (refused.fill !== undefined) await fillBox($, refused.fill)

    return
  }
  const next = afterGroupEdit(open.data, open.state, result.config.groups)
  open = { data: next.data, state: next.state }
  redraw($)
  if (edit?.kind === 'rename') await fillBox($, edit.search)
}

/** Deletes a group the person confirmed in the list (D-44, R-GRP-3), by ID: a rename meanwhile changes nothing. */
async function deleteFromList($: EngineInterface, groupId: string): Promise<void> {
  if (!open) return
  let name = open.data.groups.find((g) => g.id === groupId)?.name ?? ''
  const result = await updateConfig($, (c) => {
    name = c.groups.find((g) => g.id === groupId)?.name ?? name

    return deleteGroupById(c, groupId)
  })
  if (!open) return
  if ('error' in result) {
    const text = result.error === 'no-such-group' ? `${quote(name)} was already deleted in another chat.` : 'Your groups were busy in another chat; nothing was changed. Try again.'
    show($, { ...open.state, confirm: undefined, notice: { tone: 'warning', text } })

    return
  }
  const next = afterDelete(open.data, open.state, result.config.groups, result.config.assignments, name)
  open = { data: next.data, state: next.state }
  redraw($)
}

/** Puts `text` in the prompt box; nothing when it can't be reached (a dialog holds it). */
async function fillBox($: EngineInterface, text: string): Promise<void> {
  try {
    await $.prompt.fill({ text })
  } catch {
    // The box is busy: what it holds stays.
  }
}

// --- Wired by register.tsx ------------------------------------------------------

/** A fresh, closed list: called once per load of the module, with the marker style (R-SET-1). */
export function startList(style: MarkerStyle): void {
  open = undefined
  markerStyle = style
  band = { maxRows: 12, isWorking: false, hasSurvey: false }
}

/** `/groups` alone: opens the list in the band (R-PNL-1, R-PNL-5). */
export async function openList($: EngineInterface): Promise<void> {
  const { data, isNewer } = await load($)
  // A newer store reads as no groups: the list says why (S-9 review).
  open = { data, state: isNewer ? { ...initialState(data), notice: { tone: 'warning', text: NEWER_LIST_TEXT } } : initialState(data) }
  redraw($)
}

/** The band above the prompt: the list while it is open, else what is beneath. */
export function renderList($: EngineInterface, e: RenderInput<'AbovePrompt'>, next: Next<RenderInput<'AbovePrompt'>, RenderElement>): RenderElement | Promise<RenderElement> {
  band = { maxRows: e.props.maxRows, isWorking: e.props.isWorking, hasSurvey: e.props.hasSurvey }
  // A survey holds the band: the list yields to it.
  if (!open || e.surface !== 'terminal' || e.props.hasSurvey) return next(e)
  const { blocks, state } = layout(open.data, open.state, e.props.maxRows)
  open.state = state

  return drawBlocks($, e, blocks)
}

/** A key typed at the prompt (R-PNL-1, R-PNL-4): the list's while it is open and shown, else Claude Code's. */
export async function listKey($: EngineInterface, e: UiKeyInput, next: Next<UiKeyInput, UiKeyResult>): Promise<UiKeyResult> {
  if (!open || band.hasSurvey) return next(e)
  // While an action runs, keys are the list's and do nothing (S-9 review).
  if (actions.isBusy()) return {}
  const out = reduceKey(open.data, open.state, e, band)
  switch (out.kind) {
    case 'state':
      show($, out.state)
      if (out.fill !== undefined) await fillBox($, out.fill)
      return {}
    case 'close':
      await closeList($)
      return {}
    case 'resume':
      await actions.run(() => resume($, out.id, out.session))
      return {}
    case 'assign':
      await actions.run(() => assignFromList($, out.sessionIds, { groupId: out.groupId }))
      return {}
    case 'recolor':
    case 'rename':
      await actions.run(() => editFromList($, out))
      return {}
    case 'delete-group':
      await actions.run(() => deleteFromList($, out.groupId))
      return {}
    case 'create':
      await actions.run(() => assignFromList($, out.sessionIds, { name: out.name }))
      return {}
    case 'pass':
      break
  }
  // Claude Code's own editor edits the search (R-PNL-9, F-58); prompt.edit mirrors it.
  const result = await next(e)
  if (CARET_KEYS.has(e.key) && open) {
    try {
      const box = await $.prompt.read()
      show($, withSearch(open.data, open.state, box.text, box.cursor))
    } catch {
      // The box can't be read now: the field keeps its caret.
    }
  }

  return result
}

/** An edit of the prompt box: while the list is open it is the search (R-PNL-9), painted. */
export async function listEdit($: EngineInterface, e: PromptEditInput, next: Next<PromptEditInput, PromptEditResult>): Promise<PromptEditResult> {
  if (!open) return next(e)
  const r = await next(e)
  if (open) show($, withSearch(open.data, open.state, r.text, r.cursor))

  return { ...r, decorations: [...(r.decorations ?? []), ...searchPaint(r.text)] }
}

/** A change of the box no edit carried (undo, clear, history): mirrored too (R-PNL-9). */
export async function listChange<R>($: EngineInterface, e: PromptChangeInput, next: Next<PromptChangeInput, R>): Promise<R> {
  const r = await next(e)
  if (open) {
    show($, withSearch(open.data, open.state, e.text, e.cursor))
    try {
      await $.prompt.paint({ text: e.text, decorations: searchPaint(e.text) })
    } catch {
      // Painting is a help, never needed to search.
    }
  }

  return r
}
