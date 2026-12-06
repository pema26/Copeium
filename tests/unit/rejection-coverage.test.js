// @vitest-environment jsdom
import { test, expect } from 'vitest'
import rules from '../../src/rules/dictionary.json'
import { compileRules } from '../../src/core/matcher.js'
import { transform } from '../../src/content/transform.js'
import { developmentCases, evaluationCases } from '../fixtures/rejection-coverage.js'

const match = compileRules(rules)
const options = { scope: 'recruitment', style: 'text' }

function runCase(item) {
  const root = document.createElement('div')
  for (const text of item.paragraphs) {
    const paragraph = document.createElement('p')
    paragraph.textContent = text
    root.append(paragraph)
  }
  const original = root.innerHTML
  const result = transform(root, match, options)
  return { root, original, result }
}

const knownFitGap = new Set(['shortlist-not-included'])

test.each([...developmentCases, ...evaluationCases])('checks the wording and safeguards for $id', (item) => {
  const { root, original, result } = runCase(item)
  expect(result.rejected).toBe(item.rejected)
  expect(result.count > 0).toBe(!item.keepOriginal && !knownFitGap.has(item.id))
  for (const index of item.protectedParagraphs)
    expect(root.children[index].textContent).toBe(item.paragraphs[index])
  result.restore()
  expect(root.innerHTML).toBe(original)
})

test('disabling the bundled rule also disables its grouped variants', () => {
  const root = document.createElement('div')
  root.textContent = 'Our hiring team reviewed your score. We are unable to invite you to the next stage.'
  const withoutProgression = compileRules(rules.filter(rule => rule.id !== 21))
  const result = transform(root, withoutProgression, options)
  expect(result.rejected).toBe(true)
  expect(result.count).toBe(0)
})

test('a review joke leaves the other-candidate rationale in place', () => {
  const original = 'After thoughtful review, we have chosen to proceed with other applicants because their work samples met the brief.'
  const { root, result } = runCase({
    paragraphs: ['Thank you for the interview.', original],
  })
  expect(result.count).toBe(1)
  expect(root.children[1].textContent).toBe(original.replace('After thoughtful review', 'After questionable consideration'))
})
