import type { EngineInterface, ModelEffort, Register } from 'claude-code'
import { buildPrompt, readVerdict, RULES, type Verdict } from './judge'
import { type NextEffort, readNextEffort } from './read'

const COMMAND = 'read-next-effort'

// Haiku の返事を待つ長さ(決めたこと B4)
const JUDGE_TIMEOUT_MS = 4000

// バックグラウンドの作業の完了通知。人の返事ではないので Haiku に比べさせない(決めたこと B6)
const NOTIFICATION = '<task-notification>'

// Claude への指示に足す節。返事の最後の行に、次のターンの effort を書かせる
const SECTION = {
  id: `${COMMAND}:next-effort`,
  text: '返事の最後の行に、人の次の返事で始まる作業に要る考える量と、その作業を一言(10字ほど)で、`next_effort:<low|medium|high> <作業>` の形で1行だけ書く。選択肢を出したときは、おすすめの選択肢の作業で見積もる。この行は read-next-effort の mod が読み、次のターンの effort を切り替える。サブエージェントとして動いているときは書かない。',
  scope: 'session',
} as const

// メインスレッドだけを見る。値はこのセッションの間だけ持ち、読み直しで消える
let nextEffort: NextEffort | undefined // 前の返事に書かれた、次のターンの effort と作業の一言。undefined なら書き換えない
let level: ModelEffort | undefined // このターンで使う effort。off のときは undefined

// on / off は次のセッションにも残す。初期は on
async function isOn($: EngineInterface): Promise<boolean> {
  return (await $.store.get('enabled')) !== false
}

// shown は出す段階。返事のあとは次のターンの見積もり、ターンの始まりは実際に使う段階を渡す
function showStatus($: EngineInterface, on: boolean, shown = nextEffort?.level): void {
  if (!on) return void $.ui.status(`${COMMAND}: off`)
  $.ui.status(shown ? `effort: ${shown}` : undefined)
}

// 人の返事が、やろうとしていた作業とズレているかを Haiku に聞く。間に合わない・読めないときは undefined
async function judge($: EngineInterface, task: string, reply: string): Promise<Verdict | undefined> {
  try {
    const r = await $.model.complete({
      model: 'haiku',
      system: RULES,
      prompt: buildPrompt(task, reply),
      maxTokens: 16,
      timeoutMs: JUDGE_TIMEOUT_MS,
    })
    return r.isAnswered ? readVerdict(r.text) : undefined
  } catch {
    return undefined
  }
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
    // 切り替えたら、次に行のある返事が来るまで書き換えない
    nextEffort = undefined
    showStatus($, arg === 'on')
    // Claude Code が返事の頭に mod の名前を付けるので、ここでは名前を付けない
    return { text: arg }
  // 保存に失敗しても、エラーで止めずに知らせるだけにする
  }).catch(() => ({ text: '切り替えに失敗しました' }))

  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    // off の間は、使われない行を書かせないよう足さない
    if (!(await isOn($))) return r
    return { ...r, sections: [...r.sections, SECTION] }
  })

  // 人の依頼が届いたら、前の返事から読んだ値をこのターンの effort にする。サブエージェントのターンは触らない
  on('turn.start', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    if (!(await isOn($))) {
      level = undefined
      return next(e)
    }
    level = nextEffort?.level
    // 返事が、Claude のやろうとしていた作業とズレていたら、Haiku の選んだ段階で動く
    const text = e.text.trim()
    if (nextEffort?.task && text !== '' && !text.startsWith(NOTIFICATION)) {
      const verdict = await judge($, nextEffort.task, text)
      if (verdict && verdict !== 'same') level = verdict
      showStatus($, true, level)
    }
    return next(e)
  })

  // モデルに聞くたびに、このターンの effort で送る。effort を取らないモデルは触らない
  on('turn.step', async function* ($, e, next) {
    if (e.agentId !== undefined || level === undefined || e.effort === undefined) return yield* next(e)
    return yield* next({ ...e, effort: level })
  })

  // 返事が終わったら、最後の行から次のターンの effort を読む
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      // 行が無ければ undefined になり、次のターンは設定どおりで動く
      nextEffort = readNextEffort(e.answer)
      showStatus($, await isOn($))
    }
    return next(e)
  })

  // /clear のあとは別の作業を始めることが多いので、切る前の値を消して設定どおりに戻す
  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') {
      nextEffort = undefined
      level = undefined
      showStatus($, await isOn($))
    }
    return next(e)
  })
}
