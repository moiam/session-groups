// The band above the prompt as a test mounts it (D-23), and the drawn tree
// read back as lines: plain (what the person reads) or styled (with each
// run's color and weight, for the approved snapshots, S-7).

import type { RenderElement } from 'claude-code'

import { LIST_KEY } from '../../hooks/ui/draw'

/** The props of the band on a terminal, `maxRows` high. */
export function band(maxRows = 30, over: { isWorking?: boolean; hasSurvey?: boolean; surface?: 'terminal' | 'desktop' } = {}) {
  return {
    plugin: 'session-groups',
    surface: over.surface ?? 'terminal',
    component: 'AbovePrompt',
    props: {
      hasSurvey: over.hasSurvey ?? false,
      isCollapsed: false,
      isWorking: over.isWorking ?? false,
      maxRows,
      bodyColumns: 100,
      scroll: { offset: 0, bodyRows: maxRows - 1 },
      view: {},
    },
  } as const
}

type Node = RenderElement | string | number | boolean | null | undefined

function children(node: Node): Node[] {
  if (node === null || node === undefined || typeof node !== 'object') return []

  return ((node as { children?: Node[] }).children ?? []) as Node[]
}

function propsOf(node: Node): Record<string, unknown> {
  return node !== null && typeof node === 'object' ? ((node as { props?: Record<string, unknown> }).props ?? {}) : {}
}

/** A run's style as a short tag: its color, then b (bold), dim, inv (inverse). */
function styleTag(props: Record<string, unknown>): string {
  const parts: string[] = []
  if (typeof props.color === 'string') parts.push(props.color)
  if (props.bold === true) parts.push('b')
  if (props.dimColor === true) parts.push('dim')
  if (props.inverse === true) parts.push('inv')

  return parts.join(' ')
}

function textOf(node: Node, styled: boolean): string {
  if (typeof node === 'string') return node
  if (typeof node === 'number') return String(node)
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  const inner = children(node).map((c) => textOf(c, styled)).join('')
  if (!styled || node.type !== 'Text') return inner
  const tag = styleTag(propsOf(node))

  return tag === '' ? inner : `⟨${tag}⟩${inner}⟨/⟩`
}

/** The list's outermost Box (keyed LIST_KEY in draw.tsx), wherever the engine nests it. */
function findList(node: Node): Node | undefined {
  if (propsOf(node).key === LIST_KEY) return node
  for (const c of children(node)) {
    const found = findList(c)
    if (found !== undefined) return found
  }

  return undefined
}

/**
 * The list's rows as text: one line per row Box, the framed search field as
 * its three rows; none when the band holds no list. `styled` marks each
 * styled run as ⟨color b dim inv⟩text⟨/⟩.
 */
export function bandLines(tree: RenderElement, styled = false): string[] {
  const out: string[] = []
  for (const row of children(findList(tree))) {
    const text = textOf(row, styled)
    if (propsOf(row).borderStyle !== undefined) out.push('╭─', `│ ${text}`, '╰─')
    else out.push(text)
  }

  return out
}
