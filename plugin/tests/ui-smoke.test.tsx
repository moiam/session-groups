import { expect, test } from 'claude-code/testing'

// UI smoke test (sensor S-3). It mounts the band above the prompt on the
// terminal, where the list will live (D-23), so a tree the terminal refuses
// fails here. Neither `claude plugin validate` nor `tsc` catches such a tree:
// a <Button> with no address (no key, no label, children other than one
// string) passes both and the whole render hook is skipped (F-63, F-74).
const BAND = {
  plugin: 'session-groups',
  surface: 'terminal',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 12,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 11 },
    view: {},
  },
} as const

test('the band draws on the terminal and keeps what is beneath it', async ($, on) => {
  // Stands for the engine's own drawing beneath the plugin.
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Button } = $.ui.resolve(e)

    return <Button key="beneath" label="beneath" onPress={() => {}} />
  })

  const ui = await $.ui.mount(BAND)

  expect((await ui.find({ key: 'beneath' }))?.type).toBe('Button')
  await ui.unmount()
})

test('the terminal skips a tree whose Button has no address (F-63)', async ($, on) => {
  // Guards the platform fact the smoke test relies on. A Button's address is
  // its key, else its label, else its children when they are one string; with
  // none of them the whole render hook is skipped. If Claude Code ever draws
  // this Button, F-63 must be checked again.
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Button, Text } = $.ui.resolve(e)

    return (
      <Button onPress={() => {}}>
        <Text>●</Text> <Text>Backend</Text>
      </Button>
    )
  })

  const ui = await $.ui.mount(BAND)

  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  await ui.unmount()
})
