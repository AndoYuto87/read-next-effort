import type { EngineInterface, Register } from 'claude-code'

const COMMAND = 'read-next-effort'

// on / off は次のセッションにも残す。初期は on
async function isOn($: EngineInterface): Promise<boolean> {
  return (await $.store.get('enabled')) !== false
}

function showStatus($: EngineInterface, on: boolean): void {
  $.ui.status(on ? undefined : `${COMMAND}: off`)
}

export const register: Register = on => {
  // /read-next-effort を使えるようにし、前のセッションから残る on / off を表示する
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'next_effort の読み取りを on / off する',
      argumentHint: 'on|off',
    })
    showStatus($, await isOn($))
    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const arg = e.args.trim()
    // on / off 以外(空を含む)なら、切り替えずに今の状態を答える
    if (arg !== 'on' && arg !== 'off') {
      const now = (await isOn($)) ? 'on' : 'off'
      return { text: `今は ${now} です。/${COMMAND} on か off で切り替えます` }
    }
    await $.store.set('enabled', arg === 'on')
    showStatus($, arg === 'on')
    return { text: `${COMMAND}: ${arg}` }
  // 保存に失敗しても、エラーで止めずに知らせるだけにする
  }).catch(() => ({ text: `${COMMAND}: 切り替えに失敗しました` }))
}
