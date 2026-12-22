import { expect, test } from 'claude-code/testing'
import { readNextEffort } from '../hooks/read'

test('最後の行の段階を読む', () => {
  expect(readNextEffort('説明の文\n\n---\n進み具合:\n1. 作る\nnext_effort:medium')).toEqual({ level: 'medium' })
})

test('コロンのあとの空白は許す', () => {
  expect(readNextEffort('説明\nnext_effort: low')).toEqual({ level: 'low' })
})

test('xhigh もそのまま読む', () => {
  expect(readNextEffort('説明\nnext_effort:xhigh')).toEqual({ level: 'xhigh' })
})

test('後ろに空行が続いても読む', () => {
  expect(readNextEffort('説明\nnext_effort:high\n\n  \n')).toEqual({ level: 'high' })
})

test('バッククォートで囲んでも読む', () => {
  expect(readNextEffort('説明\n`next_effort:medium`')).toEqual({ level: 'medium' })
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

test('作業の一言も読む', () => {
  expect(readNextEffort('説明\nnext_effort:high 作り始める')).toEqual({ level: 'high', task: '作り始める' })
})

test('バッククォートで囲んでも、段階と一言を読む', () => {
  expect(readNextEffort('説明\n`next_effort:medium 直す`')).toEqual({ level: 'medium', task: '直す' })
})

test('一言が無ければ段階だけ', () => {
  expect(readNextEffort('説明\nnext_effort:high')).toEqual({ level: 'high' })
})

test('段階のすぐあとに文字が続けば読まない', () => {
  expect(readNextEffort('説明\nnext_effort:highway')).toBeUndefined()
})
