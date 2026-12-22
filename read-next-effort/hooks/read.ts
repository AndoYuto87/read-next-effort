import type { ModelEffort } from 'claude-code'

// 返事の最後の行の形。段階は effort が取る名前ならどれでも読む。前後のバッククォートとコロンのあとの空白は許す
const LINE = /^`?next_effort:\s*(low|medium|high|xhigh|max)`?$/

/**
 * 返事に書かれた、次のターンの effort を返す
 * ・空行を除いた最後の行が `next_effort:<段階>` → その段階
 * ・それ以外(行が無い・途中にしか無い・段階の名前でない)→ undefined
 */
export function readNextEffort(answer: string): ModelEffort | undefined {
  const last = answer.trimEnd().split('\n').pop()?.trim() ?? ''
  const m = last.match(LINE)
  return m ? (m[1] as ModelEffort) : undefined
}
