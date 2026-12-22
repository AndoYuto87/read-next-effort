import { expect, test } from 'claude-code/testing'
import { buildPrompt, readVerdict, REPLY_LIMIT } from '../hooks/judge'

test('Haiku の返事から判定を読む', () => {
  expect(readVerdict('same')).toBe('same')
  expect(readVerdict('Low')).toBe('low')
  expect(readVerdict('high')).toBe('high')
  expect(readVerdict('xhigh')).toBeUndefined()
  expect(readVerdict('わかりません')).toBeUndefined()
})

test('作業の一言と、先頭1000字までの人の返事を渡す', () => {
  const p = buildPrompt('作り始める', 'あ'.repeat(REPLY_LIMIT + 5))
  expect(p).toContain('<やろうとしていた作業>\n作り始める\n</やろうとしていた作業>')
  expect(p).toContain('あ'.repeat(REPLY_LIMIT))
  expect(p).not.toContain('あ'.repeat(REPLY_LIMIT + 1))
})
