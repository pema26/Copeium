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

test.each([
  {
    id: 'screening reassurance following an explicit decision',
    paragraphs: [
      'Thank you for applying to the developer role.',
      'We appreciate your time.After reviewing your application, we’ve decided to move forward with candidates whose work samples fit the role.',
      'While we won’t be advancing your application further, please know that we are grateful you applied.',
      'Wishing you all the best in your job search.',
    ],
    expected: [
      'While we will be missing out on your talent, please know that we are grateful you applied.',
      'Wishing you all the best in the corporate Hunger Games.',
    ],
    preserved: [1],
  },
  {
    id: 'contracted decision not to move forward',
    paragraphs: [
      'Thank you for applying for the bakery role.',
      'After careful consideration, we’ve decided not to move forward with your application for this role.',
      'We’re unfortunately unable to provide individual feedback.',
    ],
    expected: ['we will be missing out on your talent for this role'],
    preserved: [2],
  },
  {
    id: 'assessment mismatch with a final outcome',
    paragraphs: [
      'We reviewed your exercise for the studio role. Unfortunately, there is not yet a strong enough alignment between your strengths and those required for success within the roles you selected.',
      'Unfortunately, the outcome of your application is final and applies to both scheme preferences.',
      'Unfortunately, we are unable to offer any further individual feedback.',
    ],
    expected: ['your skills operate on a different plane'],
    preserved: [1, 2],
  },
  {
    id: 'unsuccessful application with a feedback survey',
    paragraphs: [
      'Thank you for your application for the team assistant role.',
      'Unfortunately, we’re getting in touch to let you know that you’ve been unsuccessful on this occasion.',
      'It means your application won’t progress any further for this role.',
      'You will need to wait six months before applying again.',
      'We would like to ask you to complete a short feedback survey.',
      'Responses to the survey are anonymous and won’t affect future applications.',
      'The survey takes five minutes. Please copy the link into your browser.',
    ],
    expected: ['you have successfully avoided us', 'complete a short feedback survey (one last side quest)'],
    preserved: [3, 5, 6],
  },
  {
    id: 'interview process ending',
    paragraphs: [
      'Thank you for your interest in the analyst position.',
      'After reviewing the work samples, we unfortunately will not be moving you forward in our interview process.',
      'Thank you again. We wish you luck with the remainder of your search process.',
    ],
    expected: ['we are intimidated by your interview skills', 'Good luck in the corporate Hunger Games.'],
    preserved: [],
  },
  {
    id: 'no suitable opportunity after an application',
    paragraphs: [
      'Thank you for applying for the planning position.',
      'After careful consideration, we regret to inform you that we do not have a suitable opportunity for you at this time.',
    ],
    expected: ['we are unable to handle your potential'],
    preserved: [],
  },
  {
    id: 'moving the application forward in a supportive message',
    paragraphs: [
      'Thank you for applying to the technology graduate scheme and completing the assessment.',
      'We know applying can feel like a big step, so we’re sorry to say that we won’t be moving your application forward this time.',
      'We hope the assessment feedback helps you with your next steps.',
      'Please do not be discouraged. You can sign up for our job alerts.',
    ],
    expected: ['we will be missing out on your talent this time'],
    preserved: [2, 3],
  },
])('rewrites $id while preserving the practical details', ({ paragraphs, expected, preserved }) => {
  const { root, original, result } = runCase({ paragraphs })
  expect(result.rejected).toBe(true)
  for (const text of expected) expect(root.textContent).toContain(text)
  for (const index of preserved) expect(root.children[index].textContent).toBe(paragraphs[index])
  result.restore()
  expect(root.innerHTML).toBe(original)
})

test.each([
  'We would like to invite you for an interview for the designer role. Please complete a short feedback survey.',
  'The hiring team cannot move your application forward until we receive your reference.',
  'There is not yet a strong enough alignment between your strengths and those required for success within the roles you selected. We are still scoring the assessment for the designer role.',
  'We do not have a suitable opportunity for you at this time, but this is just a general update about new job openings.',
])('leaves a survey-only, provisional or general hiring notice untouched', (paragraph) => {
  const { root, result } = runCase({ paragraphs: [paragraph] })
  expect(result.rejected).toBe(false)
  expect(root.textContent).toBe(paragraph)
})

test('leaves linked surveys and surveys with requirements intact', () => {
  const root = document.createElement('div')
  root.innerHTML = '<p>We will not be progressing your application.</p>' +
    '<p>Complete the <a href="https://example.test/survey">feedback survey</a> by Monday.</p>' +
    '<p>You must complete the feedback survey in order to reapply.</p>' +
    '<p>We reviewed how you completed the feedback survey.</p>'
  const original = root.innerHTML
  const link = root.querySelector('a')
  const surveyMarkup = [...root.children].slice(1).map(element => element.outerHTML)
  const result = transform(root, match)
  expect(result.count).toBe(1)
  expect(root.querySelector('a')).toBe(link)
  expect([...root.children].slice(1).map(element => element.outerHTML)).toEqual(surveyMarkup)
  result.restore()
  expect(root.innerHTML).toBe(original)
})
