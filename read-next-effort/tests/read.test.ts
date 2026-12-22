import { expect, test } from 'claude-code/testing'
import { readNextEffort } from '../hooks/read'

test('最後の行の段階を読む', () => {
  expect(readNextEffort('説明の文\n\n---\n進み具合:\n1. 作る\nnext_effort:medium')).toBe('medium')
})

test('コロンのあとの空白は許す', () => {
  expect(readNextEffort('説明\nnext_effort: low')).toBe('low')
})

test('xhigh もそのまま読む', () => {
  expect(readNextEffort('説明\nnext_effort:xhigh')).toBe('xhigh')
})

test('後ろに空行が続いても読む', () => {
  expect(readNextEffort('説明\nnext_effort:high\n\n  \n')).toBe('high')
})

test('バッククォートで囲んでも読む', () => {
  expect(readNextEffort('説明\n`next_effort:medium`')).toBe('medium')
})

test('行が無ければ読まない', () => {
  expect(readNextEffort('説明だけの返事')).toBeUndefined()
  expect(readNextEffort('')).toBeUndefined()
})

test('途中にしか無ければ読まない', () => {
  expect(readNextEffort('例:\n```\nnext_effort:high\n```\n以上です')).toBeUndefined()
})

test('段階の名前でなければ読まない', () => {
  expect(readNextEffort('説明\nnext_effort:fast')).toBeUndefined()
  expect(readNextEffort('説明\nnext_effort:Medium')).toBeUndefined()
})
