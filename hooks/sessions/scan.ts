// Picks a few top-level fields out of one JSONL line without parsing the rest
// (R-SES-3: "Lines are filtered by record type before parsing").
//
// A session record keeps message text, tool input and output, attachments and
// snapshots in nested values (`message`, `toolUseResult`, `attachment`…). This
// scanner walks the line's top level only and steps over every value whose key
// isn't asked for by finding where it ends, without decoding it: that text is
// never turned into a string the plugin holds. Only the asked keys' values are
// decoded, and only when they are plain strings, numbers, booleans or null.

/** The only keys the reader ever decodes (R-SES-2, R-SES-4). */
export const METADATA_KEYS = ['type', 'cwd', 'gitBranch', 'isSidechain', 'aiTitle', 'customTitle'] as const

export type MetadataKey = (typeof METADATA_KEYS)[number]

/** The asked keys a line holds at its top level, each a JSON primitive. */
export type Picked = Partial<Record<MetadataKey, string | number | boolean | null>>

const WANTED: ReadonlySet<string> = new Set(METADATA_KEYS)

/** Keys are field names: a longer one is not one of ours and isn't decoded. */
const MAX_KEY_LENGTH = 64

const QUOTE = 34 // "
const BACKSLASH = 92 // \
const COLON = 58 // :
const COMMA = 44 // ,
const OPEN_BRACE = 123 // {
const CLOSE_BRACE = 125 // }
const OPEN_BRACKET = 91 // [
const CLOSE_BRACKET = 93 // ]

function isSpace(c: number): boolean {
  return c === 32 || c === 9 || c === 10 || c === 13
}

function skipSpace(s: string, i: number): number {
  while (i < s.length && isSpace(s.charCodeAt(i))) i += 1

  return i
}

/** Index just past the string that opens at `i` (a quote), or -1 if it never closes. */
function endOfString(s: string, i: number): number {
  let j = i + 1
  for (;;) {
    const q = s.indexOf('"', j)
    if (q < 0) return -1
    let slashes = 0
    while (s.charCodeAt(q - 1 - slashes) === BACKSLASH) slashes += 1
    if (slashes % 2 === 0) return q + 1
    j = q + 1
  }
}

/** Index just past the object or array that opens at `i`, or -1 if it never closes. */
function endOfNested(s: string, i: number): number {
  let depth = 0
  let j = i
  while (j < s.length) {
    const c = s.charCodeAt(j)
    if (c === QUOTE) {
      j = endOfString(s, j)
      if (j < 0) return -1
      continue
    }
    if (c === OPEN_BRACE || c === OPEN_BRACKET) depth += 1
    else if (c === CLOSE_BRACE || c === CLOSE_BRACKET) {
      depth -= 1
      if (depth === 0) return j + 1
    }
    j += 1
  }

  return -1
}

/** Index just past a number, `true`, `false` or `null` that starts at `i`. */
function endOfScalar(s: string, i: number): number {
  let j = i
  while (j < s.length) {
    const c = s.charCodeAt(j)
    if (c === COMMA || c === CLOSE_BRACE || c === CLOSE_BRACKET || isSpace(c)) break
    j += 1
  }

  return j
}

function decodePrimitive(text: string): string | number | boolean | null | undefined {
  try {
    const value: unknown = JSON.parse(text)
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value
  } catch {
    // not a valid primitive: the caller treats the line as malformed
  }

  return undefined
}

/**
 * The asked keys at the top level of `line`, or `undefined` when the line is
 * not a JSON object (blank, cut short, an array, a bare value, garbage).
 * A key that appears twice keeps its last value, as `JSON.parse` does. A
 * nested value (object or array) under an asked key is skipped, not decoded.
 */
export function pickTopLevel(line: string): Picked | undefined {
  const out: Picked = {}
  let i = skipSpace(line, 0)
  if (line.charCodeAt(i) !== OPEN_BRACE) return undefined
  i = skipSpace(line, i + 1)
  if (line.charCodeAt(i) === CLOSE_BRACE) return skipSpace(line, i + 1) === line.length ? out : undefined

  for (;;) {
    if (line.charCodeAt(i) !== QUOTE) return undefined
    const keyEnd = endOfString(line, i)
    if (keyEnd < 0) return undefined
    const rawKey = keyEnd - i - 2 <= MAX_KEY_LENGTH ? line.slice(i + 1, keyEnd - 1) : undefined
    i = skipSpace(line, keyEnd)
    if (line.charCodeAt(i) !== COLON) return undefined
    i = skipSpace(line, i + 1)

    const c = line.charCodeAt(i)
    let end: number
    if (c === QUOTE) end = endOfString(line, i)
    else if (c === OPEN_BRACE || c === OPEN_BRACKET) end = endOfNested(line, i)
    else end = endOfScalar(line, i)
    if (end < 0 || end === i) return undefined

    // Our keys hold no escapes, so the raw text between the quotes is the key.
    if (rawKey !== undefined && WANTED.has(rawKey) && c !== OPEN_BRACE && c !== OPEN_BRACKET) {
      const value = decodePrimitive(line.slice(i, end))
      if (value === undefined) return undefined
      out[rawKey as MetadataKey] = value
    }

    i = skipSpace(line, end)
    const sep = line.charCodeAt(i)
    if (sep === CLOSE_BRACE) return skipSpace(line, i + 1) === line.length ? out : undefined
    if (sep !== COMMA) return undefined
    i = skipSpace(line, i + 1)
  }
}
