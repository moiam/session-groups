// `/groups` commands (P3 task 7, SPEC §4.6): parsing, R-CMD-1 errors, and
// each subcommand run through the engine against the synthetic samples.

import { expect, test } from 'claude-code/testing'

import { plainText } from '../hooks/commands/markdown'
import { parseCommand, tokenize } from '../hooks/commands/parse'
import { startPlugin } from './fixtures/plugin'
import { fixtureTree, SCENARIOS } from './fixtures/sessions'

const tree = fixtureTree()
const oneLineWithExample = (text: string) => !text.includes('\n') && /\. Example: \/groups /.test(text)

test('R-CMD-1: invalid input gets one line saying what was wrong and an example', () => {
  const bad = [
    'nope', 'new', 'new Mobile app', 'new A magenta', 'new "unclosed', "new 'unclosed",
    'rule', 'rule Backend', 'rule Backend colour ~/x', 'rule Backend folder', 'rules a b',
    'unrule', 'unrule Backend', 'unrule Backend x', 'unrule Backend 0', 'unrule Backend -1', 'unrule Backend 1.5',
    'add', 'add a b', 'unassign now', 'back now', 'color', 'color Backend', 'color Backend teal',
    'rename Backend', 'rename a b c', 'move Backend', 'move Backend left', 'delete', 'delete a b',
  ]
  for (const args of bad) {
    const parsed = parseCommand(args)
    expect([args, 'error' in parsed && oneLineWithExample(parsed.error)]).toEqual([args, true])
  }
})

test('R-CMD-1: errors found against the stored groups are one line with an example too', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  await p.run('new Backend')
  await p.run('new Web')
  for (const args of [
    'add Nope', 'new backend', `new ${'x'.repeat(41)}`, 'move Backend up', 'move Web down', 'unrule Backend 1',
    'rename Web BACKEND', 'rule Nope name x', 'color Nope red', 'delete Nope', 'rules Nope',
  ]) {
    const text = await p.run(args)
    expect([args, oneLineWithExample(text), text]).toEqual([args, true, text])
  }
  // An unknown group names the ones there are.
  expect(await p.run('add Nope')).toContain('groups: Backend, Web')
})

test('names with spaces go in quotes; a pattern is the rest of the line', () => {
  // Found in the owner walkthrough (2026-12-08): the error now says why and shows the fix.
  expect(parseCommand('rule Proyectos personales name *Kotar*')).toEqual({
    error: 'The group name "Proyectos personales" has spaces, so it goes in quotes. Example: /groups rule "Proyectos personales" name *Kotar*',
  })
  expect(tokenize(`new "Mobile app"  'x y' z`)).toEqual({ tokens: [{ text: 'new', start: 0, end: 3 }, { text: 'Mobile app', start: 4, end: 16 }, { text: 'x y', start: 18, end: 23 }, { text: 'z', start: 24, end: 25 }] })
  // Quotes inside a pattern are part of it, even one that opens a word and never closes (review).
  for (const pattern of ["Bob's*", "it 's", '"Fix it', "o'neil 'x"]) {
    expect(parseCommand(`rule Backend name ${pattern}`)).toEqual({ command: { kind: 'rule', group: 'Backend', ruleKind: 'name', pattern } })
  }
  expect(parseCommand("new Bob's")).toEqual({ command: { kind: 'new', name: "Bob's" } })
  expect(parseCommand('new "Mobile app" GREEN')).toEqual({ command: { kind: 'new', name: 'Mobile app', color: 'green' } })
  expect(parseCommand('new Backend')).toEqual({ command: { kind: 'new', name: 'Backend' } })
  expect(parseCommand('rule "Mobile app" name Fix the  login*')).toEqual({ command: { kind: 'rule', group: 'Mobile app', ruleKind: 'name', pattern: 'Fix the  login*' } })
  expect(parseCommand('rule Web NAME "quoted pattern"')).toEqual({ command: { kind: 'rule', group: 'Web', ruleKind: 'name', pattern: 'quoted pattern' } })
  expect(parseCommand('RULES')).toEqual({ command: { kind: 'rules' } })
  expect(parseCommand('')).toEqual({ command: { kind: 'overview' } })
  expect(parseCommand('   ')).toEqual({ command: { kind: 'overview' } })
})

test('/groups is registered for the terminal, and its text never goes to the model', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  expect(p.registered.map((c) => [c.name, c.isTerminalOnly])).toEqual([['groups', true]])
  await p.run('new A')
  await p.run('bad')
  expect(p.answers.every((a) => a.isTextDisplayOnly === true)).toBe(true)
})

test('F-67: if Claude Code refuses the name /groups, the plugin says so instead of failing', async ($, on) => {
  const p = await startPlugin($, on, { tree, refuseRegistration: true })
  expect(p.toasts).toEqual(['Session Groups could not add the /groups command.'])
})

test('new, color, rename, move: groups as SPEC §4.6 describes', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  expect(await p.run('new Backend')).toContain('«Backend» (default)')
  expect(await p.run('new "Mobile app" pink')).toContain('«Mobile app» (pink)')
  expect(await p.run('color backend cyan')).toBe('«Backend» is now cyan.')
  expect(await p.run('rename "Mobile app" Mobile')).toBe('Renamed to «Mobile»; its rules and chats stay.')
  expect(await p.run('move Mobile up')).toBe('Order now: Mobile, Backend.')
  expect(await p.run('rules')).toBe('«Mobile»: no rules (chats join it only by hand)\n«Backend»: no rules (chats join it only by hand)')
})

test('rule, rules, unrule: rules listed with their number and removed by it', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  await p.run('new Backend')
  expect(await p.run('rule Backend folder ~/work/*')).toBe('Added to «Backend»: 1. folder ~/work/*')
  expect(await p.run('rule backend name Fix the login*')).toBe('Added to «Backend»: 2. name Fix the login*')
  expect(await p.run('rules Backend')).toBe('«Backend»: 1. folder ~/work/*  2. name Fix the login*')
  expect(await p.run('unrule Backend 1')).toBe('Removed rule 1 from «Backend».')
  expect(await p.run('rules')).toBe('«Backend»: 1. name Fix the login*')
})

test('add and unassign act on the current chat (R-RULE-8)', async ($, on) => {
  const p = await startPlugin($, on, { tree, sessionId: 'chat-current' })
  await p.run('new Backend')
  expect(await p.run('unassign')).toBe('This chat was not assigned by hand: its rules decide its group.')
  expect(await p.run('add backend')).toBe('This chat is now in «Backend», by hand. /groups unassign hands it back to the rules.')
  expect(await p.run('rename Backend API')).toContain('Renamed')
  expect(await p.run('unassign')).toBe('This chat is back with the rules.')
  expect(await p.run('unassign')).toBe('This chat was not assigned by hand: its rules decide its group.')
})

test('delete asks first; only "Delete" deletes, Cancel or a dismissed dialog keeps the group (R-GRP-3)', async ($, on) => {
  const answers = ['Cancel', undefined, 'Delete']
  const p = await startPlugin($, on, { tree, answer: () => answers.shift() })
  await p.run('new Backend')
  await p.run('rule Backend branch main')
  await p.run('add Backend')
  expect(await p.run('delete Backend')).toBe('Not deleted: «Backend» stays as it was.')
  expect(await p.run('delete Backend')).toBe('Not deleted: «Backend» stays as it was.')
  expect(await p.run('delete backend')).toBe('Deleted «Backend», its rules and its chats assigned by hand. No chat was deleted.')
  expect(p.asked[0]).toBe('Delete the group «Backend»? Its 1 rule and 1 chat assigned by hand go with it; no chat is deleted.')
  expect(await p.run('rules')).toContain('No groups yet')
  // Sessions are never touched: the plugin never wrote a file.
  expect(p.fs.reads.length).toBe(0)
})

test('the text escapes markdown, so patterns, names and titles show as typed (found in the walkthrough)', async ($, on) => {
  expect(plainText('rule *Kotar* ~/work/* [x](y) `z` <b> a_b # | \\')).toBe('rule \\*Kotar\\* \\~/work/\\* \\[x\\](y) \\`z\\` \\<b\\> a\\_b \\# \\| \\\\')
  const p = await startPlugin($, on, { tree })
  await p.run('new "Proyectos personales"')
  expect(await p.run('rule Proyectos personales name *Kotar*')).toContain('Example: /groups rule "Proyectos personales" name *Kotar*')
  expect(await p.run('rule "Proyectos personales" name *Kotar*')).toBe('Added to «Proyectos personales»: 1. name *Kotar*')
  // What reaches the renderer has no markdown character left unescaped.
  const raw = p.answers.map((a) => a.text ?? '').join('\n')
  expect(raw.replace(/\\./g, '')).not.toMatch(/[\\`*_[\]<>~|#]/)
})

test('delete removes the group that was confirmed, even if another chat renamed it or reused its name meanwhile (review)', async ($, on) => {
  let during: () => Promise<void> = async () => undefined
  const p = await startPlugin($, on, { tree, answer: async () => (await during(), 'Delete') })
  await p.run('new Work')
  await p.run('rule Work branch main')
  // While the dialog is open, another chat renames Work and makes a new Work.
  during = async () => {
    await p.run('rename Work Old')
    await p.run('new Work green')
  }
  expect(await p.run('delete Work')).toBe('Deleted «Old», its rules and its chats assigned by hand. No chat was deleted.')
  expect(await p.run('rules')).toBe('«Work»: no rules (chats join it only by hand)')
  // And if another chat deleted it first (its own dialog answered at once), this one says so.
  let inner = true
  during = async () => {
    if (!inner) return
    inner = false
    await p.run('delete Work')
  }
  expect(await p.run('delete Work')).toBe('«Work» was already deleted in another chat. Nothing else was changed.')
})

test('a group name with $ patterns shows as is in an example (review)', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  await p.run("new \"Costs $'\"")
  expect(await p.run('add Nope')).toContain(`Example: /groups add "Costs $'"`)
})

test('R-RULE-9: adding a rule the group already has is a one-line error naming it (D-39)', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  await p.run('new "Proyectos personales"')
  await p.run('rule "Proyectos personales" branch main')
  await p.run('rule "Proyectos personales" name *Kotar*')
  const text = await p.run('rule "Proyectos personales" name *KOTAR*')
  expect(text).toBe('«Proyectos personales» already has that rule (rule 2). Example: /groups rules "Proyectos personales"')
  expect(oneLineWithExample(text)).toBe(true)
  expect(await p.run('rules')).toBe('«Proyectos personales»: 1. branch main  2. name *Kotar*')
})

test('examples quote a group name with spaces wherever they name it (S-9 review)', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  await p.run('new "Mobile app"')
  await p.run('new Web')
  expect(await p.run('move "Mobile app" up')).toContain('Example: /groups move "Mobile app" down')
  expect(await p.run('move Web down')).toContain('Example: /groups move Web up')
  expect(await p.run('unrule "Mobile app" 3')).toContain('see /groups rules "Mobile app"')
})

test('the /groups description names every subcommand its hint offers (S-9 review)', async ($, on) => {
  const p = await startPlugin($, on, { tree })
  const spec = p.registered.find((c) => c.name === 'groups')
  const offered = (spec?.argumentHint ?? '').replace(/[[\]]/g, '').split('|')
  expect(offered.length).toBeGreaterThan(5)
  for (const sub of offered) expect(spec?.description ?? '').toMatch(new RegExp(`\\b${sub}\\b`))
})

test('with groups saved by a newer version, every command says so instead of answering as if there were none (S-9 review)', async ($, on) => {
  const p = await startPlugin($, on, { tree, store: { config: { version: 99, groups: 'a new shape' } } })
  for (const args of ['rules', 'back', 'unassign', 'delete Backend', 'new Web']) {
    expect([args, await p.run(args)]).toEqual([args, 'Your groups were saved by a newer version of Session Groups; update the plugin to use them. Nothing was changed.'])
  }
})
