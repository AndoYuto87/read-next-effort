import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

let status: string | undefined
let lastEffort: string | number | undefined

async function turn(
  $: Engine,
  text: string,
  opts: { steps?: number; agentId?: string; answer?: string; effort?: null } = {},
): Promise<(string | number | undefined)[]> {
  const turnId = `t-${Math.random()}`
  const { agentId } = opts
  const effort = opts.effort === null ? undefined : 'high'
  await $.turn.start({ text, turnId, agentId })
  const sent: (string | number | undefined)[] = []
  for (let i = 0; i < (opts.steps ?? 1); i++) {
    const stream = $.turn.step({ turnId, index: i, model: 'opus', effort, messageCount: 1, agentId })
    for await (const _ of stream) void _
    sent.push(lastEffort)
  }
  await $.turn.complete({ turnId, answer: opts.answer ?? '', durationMs: 0, isAborted: false, reason: 'answer', agentId })
  return sent
}

function engine(on: Parameters<Parameters<typeof test>[1]>[1], store: Record<string, unknown> = {}) {
  status = undefined
  lastEffort = undefined
  mock.store(on, store)
  on('command.register', () => ({ value: { command: 'read-next-effort' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.status', (_, e) => ((status = e.text), { value: undefined }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.step', async function* (_, e) {
    lastEffort = e.effort
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [] }
  })
  on('turn.complete', () => ({ text: '' }))
  on('session.end', () => ({ sessionId: 's' }))
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: '本体の指示', scope: 'shared' }] }))
}

async function compose($: Engine): Promise<string[]> {
  const r = await $.prompt.compose({ model: 'opus', promptModel: 'opus', surfaces: [], tools: [], outputStyle: null, traits: [] })
  return r.sections.map(s => s.id)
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

test('前の返事の値で、次のターンの全ステップを書き換える', async ($, on) => {
  engine(on)
  await start($)
  await turn($, '案を出して', { answer: '1. 直す\nnext_effort:medium' })
  expect(status).toBe('effort: medium')
  expect(await turn($, '1', { steps: 3 })).toEqual(['medium', 'medium', 'medium'])
})

test('行が無ければ書き換えず、表示も出さない', async ($, on) => {
  engine(on)
  await start($)
  await turn($, '説明して', { answer: '説明だけ' })
  expect(status).toBeUndefined()
  expect(await turn($, 'ありがとう')).toEqual(['high'])
})

test('行の無い返事のあとは、前の値を引き継がない', async ($, on) => {
  engine(on)
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  await turn($, 'b', { answer: '行なし' })
  expect(status).toBeUndefined()
  expect(await turn($, 'c')).toEqual(['high'])
})

test('最初の依頼は書き換えない', async ($, on) => {
  engine(on)
  await start($)
  expect(await turn($, '最初の依頼')).toEqual(['high'])
})

test('完了通知のターンも、直前の返事の値で動く', async ($, on) => {
  engine(on)
  await start($)
  await turn($, '調べて', { answer: 'next_effort:low' })
  expect(await turn($, '<task-notification>done</task-notification>')).toEqual(['low'])
})

test('サブエージェントは書き換えず、その返事も読まない', async ($, on) => {
  engine(on)
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  expect(await turn($, 'サブの依頼', { agentId: 'a1', answer: 'next_effort:xhigh' })).toEqual(['high'])
  expect(await turn($, 'b')).toEqual(['low'])
})

test('effort を取らないモデルは触らない', async ($, on) => {
  engine(on)
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  expect(await turn($, 'b', { effort: null })).toEqual([undefined])
})

test('off の間は書き換えない', async ($, on) => {
  engine(on, { enabled: false })
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  expect(status).toBe('read-next-effort: off')
  expect(await turn($, 'b')).toEqual(['high'])
})

test('on にしたら、次に行のある返事が来てから書き換える', async ($, on) => {
  engine(on, { enabled: false })
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  await run($, 'on')
  expect(await turn($, 'b', { answer: 'next_effort:medium' })).toEqual(['high'])
  expect(await turn($, 'c')).toEqual(['medium'])
})

test('/clear で値を消す', async ($, on) => {
  engine(on)
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  await $.session.end({ reason: 'clear' } as never)
  expect(status).toBeUndefined()
  expect(await turn($, 'b')).toEqual(['high'])
})

test('/clear 以外の終わり方では値を消さない', async ($, on) => {
  engine(on)
  await start($)
  await turn($, 'a', { answer: 'next_effort:low' })
  await $.session.end({ reason: 'other' } as never)
  expect(await turn($, 'b')).toEqual(['low'])
})

test('on なら、指示の最後に節を1つ足す', async ($, on) => {
  engine(on)
  await start($)
  expect(await compose($)).toEqual(['intro', 'read-next-effort:next-effort'])
})

test('off なら節を足さず、on に戻すと足す', async ($, on) => {
  engine(on)
  await start($)
  await run($, 'off')
  expect(await compose($)).toEqual(['intro'])
  await run($, 'on')
  expect(await compose($)).toEqual(['intro', 'read-next-effort:next-effort'])
})
