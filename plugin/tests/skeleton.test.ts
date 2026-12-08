import { expect, test } from 'claude-code/testing'

// The plugin loads and registers exactly one command, /groups (P3). What the
// command does is in tests/commands.test.ts.
test('the plugin registers /groups and nothing else', async ($, on) => {
  const registered: string[] = []
  on('command.register', (_, e) => {
    registered.push(e.name)

    return { value: { command: e.name } }
  })

  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  expect(registered).toEqual(['groups'])
})
