// The band's tree, from the blocks lines.ts lays out (R-PNL-2, R-CLR-1 to
// R-CLR-3). No Buttons: the list is driven by the prompt's keys (D-25), so
// nothing here needs an address (F-63, F-74). Each line is one row: long
// text is cut at the end, never wrapped, so the band keeps its height.

import type { Elements } from 'claude-code'

import type { Block, Segment } from './lines'

/** The key of the list's outermost Box: one row Box per block inside it. */
export const LIST_KEY = 'session-groups-list'

function segmentProps(s: Segment): Record<string, string | boolean> {
  const props: Record<string, string | boolean> = {}
  if (s.color !== undefined) props.color = s.color
  if (s.bold) props.bold = true
  if (s.dim) props.dimColor = true
  if (s.inverse) props.inverse = true

  return props
}

/** Draws with the terminal's own elements, which register.tsx hands over. */
export function drawBlocks({ Box, Text }: Pick<Elements['terminal'], 'Box' | 'Text'>, blocks: readonly Block[]) {
  const runs = (segments: readonly Segment[]) => (
    <Text wrap="truncate-end">
      {segments.map((s) => (
        <Text {...segmentProps(s)}>{s.text}</Text>
      ))}
    </Text>
  )

  return (
    <Box key={LIST_KEY} flexDirection="column">
      {blocks.map((b) =>
        b.kind === 'search' ? (
          <Box key={b.key} borderStyle="round" borderColor="promptBorder" paddingX={1}>
            {runs(b.segments)}
          </Box>
        ) : (
          <Box key={b.key}>{runs(b.segments)}</Box>
        ),
      )}
    </Box>
  )
}
