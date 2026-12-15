// `/groups back` (R-PNL-11, D-22): returns to the chat left from the list.
//
// A command can't swap the conversation its own hook is answering
// (`session.load` rejects from `command.run`), but a load started once the
// hook has returned resumes (F-57). So the command answers first, and the
// load runs a moment later; how it went is told in a toast.

import type { Host } from '../host'
import { claudeConfigDir, projectOfTranscript, readSessions } from '../sessions/read'
import { isFromFolder, resumeInstruction } from '../sessions/resume'
import { shownTitle } from '../sessions/title'
import { resumedText } from '../ui/model'
import { setBack } from '../store/config'
import { readConfig, updateConfig } from '../store/store'

/** How long the load waits for the command's hook to have returned (F-57: 300 ms worked 2/2). */
export const BACK_DELAY_MS = 300

const q = (text: string) => `«${text}»`

export const BACK_BUSY_TEXT = 'Could not go back now: Claude Code waits while Claude responds or a dialog is open. Run /groups back again then.'

/** The text `/groups back` shows; the load itself starts after the hook returns. */
export async function goBack(host: Host): Promise<string> {
  const { config } = await readConfig(host)
  const backId = config.back?.sessionId
  if (backId === undefined) return 'Nothing to go back to yet: resume a chat from the /groups list first, and /groups back returns here.'
  const currentId = await host.session.id()
  if (backId === currentId) return 'This is the chat /groups back returns to.'

  const dir = await claudeConfigDir(host)
  const sessions = dir === undefined ? [] : await readSessions(host, dir)
  const target = sessions.find((s) => s.id === backId)
  let project: string | undefined
  try {
    project = projectOfTranscript((await host.session.info()).transcriptPath)
  } catch {
    project = undefined
  }
  // R-PNL-7: another project's chat can't be loaded here. Without the
  // project, compare folders, as the list does (isElsewhere, S-9 review).
  const isElsewhere = target !== undefined && (project !== undefined ? target.project !== project : !isFromFolder(target, await host.session.cwd()))
  if (target && isElsewhere) return `${q(shownTitle(target))} is in another folder. To go back to it, ${resumeInstruction(target)}`

  const title = target ? q(shownTitle(target)) : 'the chat you left'
  const from = sessions.find((s) => s.id === currentId)
  const load = async () => {
    await host.clock.sleep(BACK_DELAY_MS)
    try {
      const result = await host.session.load({ id: backId })
      if (result.skip !== undefined) {
        host.ui.toast(`Not back: ${result.skip}`)

        return
      }
    } catch {
      host.ui.toast(BACK_BUSY_TEXT)

      return
    }
    // The way back now leads to the chat just left, so back goes to and fro.
    const saved = await updateConfig(host, (c) => setBack(c, currentId))
    host.ui.toast(resumedText(`Back in ${title}.`, from, !('error' in saved)))
  }
  void load().catch(() => host.ui.toast(BACK_BUSY_TEXT))

  return `Going back to ${title}…`
}
