import { expect, test } from 'claude-code/testing'

// P2 skeleton: the plugin loads and registers no command yet.
test('the skeleton registers no command', async ($, on) => {
  const registered: string[] = []
  on('command.register', (_, e) => {
    registered.push(e.name)

    return { value: { command: e.name } }
  })

  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect(registered).toEqual([])
})
