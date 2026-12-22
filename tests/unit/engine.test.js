import { test, expect } from 'vitest'
import rules from '../../src/rules/dictionary.json'
import { compileRules } from '../../src/core/matcher.js'
import { classify } from '../../src/core/classifier.js'

const match = compileRules(rules)
test('preserves the candidate dictionary and three amendments', () => {
  expect(rules.map((rule) => rule.id)).toEqual(
    Array.from({ length: 82 }, (_, i) => i + 1),
  )
  expect(rules[31].replacement).toBe('After a five second look')
  expect(rules[49].replacement).toBe('A corporate Hunger Games battle royale')
  expect(rules[71].replacement).toBe('Good luck in the corporate Hunger Games')
  expect(rules[44].replacement).toBe('We have decided to reject you. Clearly, our decision-making needs work')
})
test.each([
  ['UNFORTUNATELY, WE WILL NOT BE PROGRESSING YOUR APPLICATION!', 'FORTUNATELY'],
  ['regrettably, we will not be progressing your application.', 'delightfully'],
  ['your application was unsuccessful.', 'your talent remains undiscovered'],
  [
    'we won’t be progressing your application further.',
    'we will be missing out on your talent',
  ],
  ['future endeavors', 'upcoming side quests'],
  ['after\u00a0careful consideration', 'after questionable consideration'],
])('matches %s once', (input, expected) => {
  expect(match(input)[0]?.replacement).toBe(expected)
})
test('matches boundaries and prioritises the longer overlapping pattern', () => {
  expect(match('unsuccessfully unrejected malheureusement')).toEqual([])
  expect(
    match(
      'Unfortunately, after careful consideration, we will not be progressing your application.',
    ).map((m) => m.id),
  ).toEqual([1, 31, 21])
})
test('literal custom patterns and replacement strings', () => {
  const custom = compileRules([
    {
      id: 'custom',
      patterns: ['a.b'],
      replacement: '<img onerror=x>',
      enabled: true,
    },
  ])
  expect(custom('axb a.b').map((m) => m.original)).toEqual(['a.b'])
})
test('custom matches across sentences check each sentence for protected wording', () => {
  const custom = compileRules([
    {
      id: 'custom-status',
      patterns: ['Status update. Thank you', 'Status update. Please reply'],
      replacement: 'An update',
      enabled: true,
    },
  ])
  expect(custom('Status update. Thank you for applying.')).toHaveLength(1)
  expect(custom('Status update. Please reply to confirm.')).toEqual([])
})
test.each([
  ['Unfortunately, we will not be progressing your application.', true],
  ['Unfortunately, you have been rejected.', false],
  ['We have selected another candidate for the position.', true],
  ['Your application was unsuccessful.', false],
  [
    'Your application for the job was reviewed. Unfortunately, your application was unsuccessful.',
    true,
  ],
  [
    'Unfortunately, your interview time is no longer available. We would like to offer you another appointment.',
    false,
  ],
  [
    'Your loan application was unsuccessful. Please contact the applications team.',
    false,
  ],
  ['Unfortunately, maintenance takes place tomorrow.', false],
  ['We are pleased to offer you the role.', false],
  ['We reviewed your application for the training contract. We will not be inviting you for an interview.', true],
  ['We will not invite you to an interview for the trainee role.', true],
  ['After the assessment, we won’t be proceeding with your application.', true],
  ['After review for the industrial placement, you have unfortunately not been selected.', true],
  ['The closing date for our graduate programme has passed. We are unable to offer any extensions.', false],
  ['We received many applications and cannot interview every candidate who applies.', false],
  ['The decision has been made not to move forward with your candidacy at this time.', true],
  ['It was decided not to advance your application to the final round.', true],
  ['We have made the decision to not proceed with your application.', true],
  ['Your application is not being taken forward.', true],
  ['Your candidacy will not be considered further.', true],
  ['The decision was made not to advance your application until we receive your references.', false],
  ['The decision has been made to move forward with your candidacy.', false],
  ['The decision has been made not to move forward with the panel meeting.', false],
])('classifies original wording: %s', (text, expected) =>
  expect(classify(text)).toBe(expected),
)

test.each([
  ['We will not be inviting you for an interview.', [27]],
  ['We will not be progressing your application any further at this time.', [21]],
  ['We will not be advancing your application to the next step.', [21]],
  ['You have unfortunately not been selected to continue with the application process.', [20]],
  ['We are unable to progress your application further.', [21]],
  ['Unfortunately, we will not be moving forward with your application.', [1, 22], ' with your application.'],
  ['Unfortunately, we won’t be proceeding with your application.', [1, 21]],
  ['We would like to wish you the best of luck with your job search.', [72]],
])('maps %s to its existing replacement rule', (text, ids, remainder = '.') => {
  const changes = match(text)
  expect(changes.map(change => change.id)).toEqual(ids)
  expect(text.slice(changes.at(-1).end)).toBe(remainder)
})

const decision = 'we will not be progressing your application'
const feedback = 'we are only able to provide feedback to candidates following an interview'

test.each([
  ['Unfortunately!', []],
  ['Sadly, maintenance is scheduled for Tuesday.', []],
  ['Regrettably, your application timing cannot be confirmed.', []],
  ['Due to the high number of applications we receive, we cannot respond individually.', []],
  ['Due to the high number of applications we receive, ' + decision + '.', [41, 21]],
  ['We regret to inform you that ' + decision + '.', [11, 21]],
  ['We are sorry to say that, after careful consideration, ' + decision + '.', [12, 31, 21]],
  ['After careful consideration, unfortunately ' + decision + '.', [31, 1, 21]],
  ['We are sorry to say that unfortunately, ' + decision + '.', [21]],
  ['Unfortunately on this occasion you have not been successful.', [1, 16]],
  ['Unfortunately, ' + feedback + '. In this case, ' + decision + '.', [21]],
  ['Unfortunately, ' + feedback + '; ' + decision + '.', []],
  ['Unfortunately, ' + feedback + ', and ' + decision + '.', []],
  ['Unfortunately, ' + decision + ' and we cannot provide feedback.', []],
  ['Unfortunately, we will not be moving forward with our feedback scheme.', []],
  ['We have decided not to proceed with interviews this week.', []],
  ['We have decided not to proceed with your application.', [24]],
])('checks the original sentence before changing tone in %s', (text, ids) => {
  expect(match(text).map(change => change.id)).toEqual(ids)
})

test('a disabled or displaced decision cannot authorise a tone change', () => {
  const text = 'Unfortunately, ' + decision + '.'
  const disabled = compileRules(rules.filter(rule => rule.id !== 21))
  expect(disabled(text)).toEqual([])

  const custom = {
    id: 'custom-application-status',
    enabled: true,
    patterns: [decision + ' for the trainee role'],
    replacement: 'the status is available in the portal',
  }
  const displaced = compileRules([...rules, custom])
  expect(displaced(text.slice(0, -1) + ' for the trainee role.').map(change => change.id))
    .toEqual([custom.id])
})

test('checks context in all-mail mode and respects recruitment-only scopes', () => {
  const text = 'Unfortunately, ' + decision + '.'
  expect(match('Unfortunately, ' + feedback + '.', false)).toEqual([])
  const scoped = compileRules(rules.map(rule => rule.id === 21
    ? { ...rule, scope: 'recruitmentOnly' }
    : rule))
  expect(scoped(text, false)).toEqual([])
  expect(scoped(text, true).map(change => change.id)).toEqual([1, 21])
})

test('the job-search joke fits a well-wish and leaves instructions and advice alone', () => {
  expect(match('We wish you success in your job search.').map(change => change.replacement))
    .toEqual(['the corporate Hunger Games'])
  expect(match('Best wishes for your job hunt and future professional endeavours.').map(change => change.id))
    .toEqual([81])
  expect(match('We wish you success in your job search.', false)).toEqual([])
  expect(match('Our recruiters can help with your job search.')).toEqual([])
  expect(match('We wish you success in your job search. Please apply again by 20 March.').map(change => change.id))
    .toEqual([81])
})
