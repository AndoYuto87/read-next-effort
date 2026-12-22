import type { ModelEffort } from 'claude-code'

// 返事の最後の行に書かれた、次のターンの effort と、Claude がやろうとしている作業の一言
export type NextEffort = {
  level: ModelEffort
  task?: string // 一言が無い行(`next_effort:high` だけ)では undefined
}

// 返事の最後の行の形。段階は effort が取る名前ならどれでも読む。前後のバッククォートとコロンのあとの空白は許す
const LINE = /^`?next_effort:\s*(low|medium|high|xhigh|max)(?:\s+(.+?))?`?$/

/**
 * 返事に書かれた、次のターンの effort と作業の一言を返す
 * ・空行を除いた最後の行が `next_effort:<段階> <作業>` → 段階と作業
 * ・空行を除いた最後の行が `next_effort:<段階>` → 段階だけ
 * ・それ以外(行が無い・途中にしか無い・段階の名前でない)→ undefined
 */
export function readNextEffort(answer: string): NextEffort | undefined {
  const last = answer.trimEnd().split('\n').pop()?.trim() ?? ''
  const m = last.match(LINE)
  if (!m) return undefined
  const task = m[2]?.trim()
  return task ? { level: m[1] as ModelEffort, task } : { level: m[1] as ModelEffort }
}
