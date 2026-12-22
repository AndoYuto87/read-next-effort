import { expect, mock, test } from 'claude-code/testing'

let status: string | undefined

function engine(on: Parameters<Parameters<typeof test>[1]>[1], store: Record<string, unknown> = {}) {
  status = undefined
  mock.store(on, store)
  on('command.register', () => ({ value: { command: 'read-next-effort' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', (_, e) => ((status = e.text), { value: undefined }))
}

const start = ($: Parameters<Parameters<typeof test>[1]>[0]) =>
  $.session.start({ cwd: '/', surface: 'vscode', isInteractive: true })

const run = ($: Parameters<Parameters<typeof test>[1]>[0], args: string) =>
  $.command.run({ command: 'read-next-effort', args, origin: { kind: 'composer' }, presentation: { layout: 'main', columns: 80 } } as never)

test('off にすると「read-next-effort: off」と出す', async ($, on) => {
  engine(on)
  await start($)
  expect(await run($, 'off')).toMatchObject({ text: 'read-next-effort: off' })
  expect(status).toBe('read-next-effort: off')
})

test('off のまま始まったセッションでも off と出す', async ($, on) => {
  engine(on, { enabled: false })
  await start($)
  expect(status).toBe('read-next-effort: off')
})

test('on に戻すと off の表示を消す', async ($, on) => {
  engine(on, { enabled: false })
  await start($)
  await run($, 'on')
  expect(status).toBeUndefined()
})

test('引数なしなら今の状態を答える', async ($, on) => {
  engine(on)
  await start($)
  expect(await run($, '')).toMatchObject({ text: '今は on です。/read-next-effort on か off で切り替えます' })
  await run($, 'off')
  expect(await run($, '')).toMatchObject({ text: '今は off です。/read-next-effort on か off で切り替えます' })
})
