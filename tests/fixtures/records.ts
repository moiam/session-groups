// Synthetic session-file records (P3 task 1). Shapes follow PLATFORM-FACTS
// F-2, F-59 and F-80: record types and key names counted over local files,
// no values copied. Every value here is invented.
//
// Rule for this file: every record the reader must NOT read (SPEC R-SES-3)
// carries SENTINEL in each field that would hold content. Title records never
// do, because their text is what the reader returns.

export const SENTINEL = 'SENTINEL-CONTENT-MUST-NOT-LEAK'

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }
export type JsonRecord = { [key: string]: JsonValue }

/** Where a conversation record says it ran. Leave a key out to drop the field. */
export interface Where {
  sessionId: string
  cwd?: string
  gitBranch?: string
  isSidechain?: boolean
}

let clock = Date.UTC(2026, 10, 1)
let serial = 0

function stamp(): string {
  clock += 1000
  return new Date(clock).toISOString()
}

function uuid(): string {
  serial += 1
  return `0000${serial.toString(16).padStart(4, '0')}-5e55-4000-8000-000000000000`
}

/** The envelope Claude Code puts on conversation records (user, assistant, system, attachment). */
function envelope(where: Where): JsonRecord {
  const out: JsonRecord = { parentUuid: null, isSidechain: where.isSidechain ?? false, userType: 'external', entrypoint: 'cli' }
  if (where.cwd !== undefined) out.cwd = where.cwd
  out.sessionId = where.sessionId
  out.version = '2.1.337'
  if (where.gitBranch !== undefined) out.gitBranch = where.gitBranch
  out.uuid = uuid()
  out.timestamp = stamp()

  return out
}

// --- Conversation records: they carry cwd, gitBranch, isSidechain ---------

export function userText(where: Where): JsonRecord {
  return { ...envelope(where), type: 'user', message: { role: 'user', content: `Please refactor the parser. ${SENTINEL}` }, promptId: uuid() }
}

export function assistantText(where: Where, extra = ''): JsonRecord {
  return {
    ...envelope(where),
    type: 'assistant',
    requestId: `req_${SENTINEL}`,
    message: {
      id: `msg_${serial}`,
      type: 'message',
      role: 'assistant',
      model: 'claude-opus-5-5',
      content: [
        { type: 'thinking', thinking: `Thinking about it. ${SENTINEL}`, signature: SENTINEL },
        { type: 'text', text: `Here is the plan. ${SENTINEL}${extra}` },
      ],
      stop_reason: 'end_turn',
      usage: { input_tokens: 10, output_tokens: 20 },
    },
  }
}

export function assistantToolUse(where: Where): JsonRecord {
  return {
    ...envelope(where),
    type: 'assistant',
    message: {
      id: `msg_${serial}`,
      type: 'message',
      role: 'assistant',
      model: 'claude-opus-5-5',
      content: [{ type: 'tool_use', id: `toolu_${serial}`, name: 'Bash', input: { command: `echo ${SENTINEL}`, description: SENTINEL } }],
      stop_reason: 'tool_use',
      usage: { input_tokens: 10, output_tokens: 20 },
    },
  }
}

/**
 * A tool result. `toolUseResult` nests keys that share names with the fields
 * the reader looks for (`cwd`, `type`, `customTitle`), and the message text
 * holds a title record written as text: a reader that looks below the top
 * level, or matches text instead of parsing, picks them up.
 */
export function userToolResult(where: Where): JsonRecord {
  return {
    ...envelope(where),
    type: 'user',
    message: {
      role: 'user',
      content: [
        {
          type: 'tool_result',
          tool_use_id: `toolu_${serial}`,
          content: `{"type":"custom-title","customTitle":"${SENTINEL}","cwd":"/${SENTINEL}"}`,
        },
      ],
    },
    toolUseResult: {
      stdout: SENTINEL,
      stderr: SENTINEL,
      cwd: `/trap/${SENTINEL}`,
      gitBranch: SENTINEL,
      type: 'custom-title',
      customTitle: SENTINEL,
      aiTitle: SENTINEL,
      isSidechain: true,
    },
  }
}

export function attachment(where: Where): JsonRecord {
  return { ...envelope(where), type: 'attachment', attachment: { type: 'file', filename: `${SENTINEL}.txt`, content: SENTINEL } }
}

export function system(where: Where): JsonRecord {
  return { ...envelope(where), type: 'system', subtype: 'informational', content: `Compacted. ${SENTINEL}`, level: 'info', isMeta: false }
}

// --- Title records (F-59): the only text the reader returns ---------------

export function aiTitle(sessionId: string, aiTitle: JsonValue): JsonRecord {
  return { type: 'ai-title', aiTitle, sessionId }
}

export function customTitle(sessionId: string, customTitle: JsonValue): JsonRecord {
  return { type: 'custom-title', customTitle, sessionId }
}

// --- Records the reader must never read (R-SES-3) --------------------------
// One builder per type counted in F-80, each holding SENTINEL.

export function otherRecords(sessionId: string): JsonRecord[] {
  const s = SENTINEL

  return [
    { type: 'mode', mode: s, sessionId },
    { type: 'permission-mode', permissionMode: s, sessionId },
    { type: 'atis-latch', atis: s, sessionId },
    { type: 'session-owner', accountUuid: s, organizationUuid: s, sessionId },
    { type: 'agent-setting', agentSetting: s, sessionId },
    { type: 'agent-name', agentName: s, sessionId },
    { type: 'agent-color', agentColor: s, sessionId },
    { type: 'last-prompt', lastPrompt: s, leafUuid: s, sessionId },
    { type: 'queue-operation', operation: 'enqueue', content: s, sessionId, timestamp: stamp() },
    { type: 'file-history-snapshot', messageId: s, snapshot: { trackedFileBackups: { [s]: s } }, isSnapshotUpdate: false },
    { type: 'file-history-delta', messageId: s, backup: s, trackingPath: s, timestamp: stamp() },
    { type: 'cost-state', totalCostUSD: 1.5, modelUsage: { [s]: { costUSD: 1 } }, sessionId },
    { type: 'api-request', params: { system: s }, base: s, tail: s, sessionId, timestamp: stamp() },
    { type: 'api-request-blob', hash: s, message: { role: 'user', content: s }, sessionId },
    { type: 'api-request-shape', shape: s, shapeHash: s, sessionId, timestamp: stamp() },
    { type: 'api-request-route', credential: s, provider: s, sessionId },
    { type: 'tools-used', tools: [s], sessionId },
    { type: 'derived-from', sessions: [s], sessionId, v: 1 },
    { type: 'continued-in', continuedInSessionId: s, sessionId, timestamp: stamp() },
    { type: 'data-flow-records', records: [s], snapshot: s, sessionId, v: 1 },
    { type: 'data-flow-incomplete', codes: [s], sessionId, v: 1 },
    { type: 'frame-link', title: s, path: s, frameUrl: s, sessionId, timestamp: stamp() },
    { type: 'artifact-comment-monitor', artifacts: [s], sessionId, v: 1 },
    { type: 'artifact-autoreact-ledger', accountUuid: s, artifacts: [s], sessionId, v: 1 },
  ]
}

/** Record types Claude Code does not write today (R-SES-5): skipped, never fatal. */
export function unknownRecords(sessionId: string): JsonRecord[] {
  return [
    { type: 'future-record', payload: SENTINEL, sessionId },
    { sessionId, note: `${SENTINEL} (no type at all)` },
    { type: 42, text: SENTINEL },
    { type: 'mystery', nested: { type: 'custom-title', customTitle: SENTINEL } },
  ]
}

/** One JSONL line per record, each ending in a newline, as Claude Code appends them (F-1). */
export function jsonl(records: readonly JsonRecord[]): string {
  return records.map((r) => `${JSON.stringify(r)}\n`).join('')
}
