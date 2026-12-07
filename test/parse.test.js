import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseQuiz } from '../src/index.js'

test('? / + / = layout', () => {
  assert.deepEqual(parseQuiz('? 2 + 2 = ?\n= 3\n+ 4\n= 5'), [{ q: '2 + 2 = ?', opts: ['3', '4', '5'], correct: 1 }])
})

test('lettered layout with an answer line in Uzbek, Russian and English', () => {
  for (const key of ["To'g'ri javob: B", 'Javob: B', 'Ответ: Б', 'Answer: B']) {
    assert.deepEqual(parseQuiz(`1. Capital of Uzbekistan?\nA) Samarkand\nB) Tashkent\nC) Bukhara\n${key}`),
      [{ q: 'Capital of Uzbekistan?', opts: ['Samarkand', 'Tashkent', 'Bukhara'], correct: 1 }], key)
  }
})

test('options on one line and a marked answer', () => {
  assert.deepEqual(parseQuiz('1. 3.5 + 2 = ?\nA) 5 *B) 5.5 C) 6'), [{ q: '3.5 + 2 = ?', opts: ['5', '5.5', '6'], correct: 1 }])
})

test('answer key at the end', () => {
  const qs = parseQuiz('1. One?\nA) a1\nB) b1\n2. Two?\nA) a2\nB) b2\n3. Three?\nA) a3\nB) b3\nAnswers:\n1-A 2-B 3-A')
  assert.deepEqual(qs.map(q => q.correct), [0, 1, 0])
  assert.deepEqual(qs[2].opts, ['a3', 'b3'])
})

test('unanswered questions are returned only on request', () => {
  const text = '1. One?\nA) x\nB) y'
  assert.deepEqual(parseQuiz(text), [])
  assert.equal(parseQuiz(text, { allowUnanswered: true })[0].correct, -1)
})

test('empty input', () => assert.deepEqual(parseQuiz(''), []))
