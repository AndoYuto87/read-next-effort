// 返事が、Claude のやろうとしていた作業とズレているかを Haiku に聞く部品。フックからは呼ばれるだけで、$ には触らない

// Haiku に渡す人の返事の長さ(文字数)
export const REPLY_LIMIT = 1000

// Haiku の system に渡す頼み方(決めたこと B8)
export const RULES = 'あなたは、AI に届いた人の返事が、AI がこれからやろうとしていた作業を頼んでいるかを見る係です。頼んでいる(選択肢を選ぶ・同意する・その作業に指示を足す)なら same とだけ返してください。頼んでいない(返事の中身への質問・相づち・別の作業)なら、その返事に応えるのに要る考える量を low / medium / high の1語で返してください。迷ったら same にしてください。'

// Haiku の返事。same はズレていない(Claude の見積もりを使う)
export type Verdict = 'same' | 'low' | 'medium' | 'high'

export function buildPrompt(task: string, reply: string): string {
  return `<やろうとしていた作業>\n${task}\n</やろうとしていた作業>\n\n<人の返事>\n${reply.slice(0, REPLY_LIMIT)}\n</人の返事>`
}

/**
 * Haiku の返事から、ズレの判定を返す
 * ・same / low / medium / high のどれかが書いてある → それ
 * ・それ以外(xhigh などを含む)→ undefined
 */
export function readVerdict(text: string): Verdict | undefined {
  const m = text.toLowerCase().match(/\b(same|low|medium|high)\b/)
  return m ? (m[1] as Verdict) : undefined
}
