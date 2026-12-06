// @vitest-environment jsdom
import { test, expect } from 'vitest'
import rules from '../../src/rules/dictionary.json'
import { compileRules } from '../../src/core/matcher.js'
import { transform, planBody } from '../../src/content/transform.js'
import { editorialCases, reviewMarkup } from '../fixtures/editorial-review.js'
import {
  passiveDecision, passiveClosing, passiveRewrittenDecision, passiveRewrittenClosing,
} from '../fixtures/providers.js'
const options = { color: '#cdebd6', scope: 'recruitment' }
const match = compileRules(rules)
function body(html) {
  const root = document.createElement('div')
  root.innerHTML = html
  return root
}
test('retains inline formatting and exactly restores original nodes across matches', () => {
  const root = body(
    'Unfortu<strong>nately</strong>, after <em>careful</em> consideration, we will not be progressing your application.',
  )
  const original = root.innerHTML
  const strong = root.querySelector('strong')
  const text = strong.firstChild
  const result = transform(root, match, options)
  expect(root.textContent).toBe(
    'Fortunately, after careful consideration, we will be missing out on your talent.',
  )
  expect(result.count).toBe(2)
  expect(root.querySelector('[data-copeium-mark]').hasAttribute('title')).toBe(false)
  expect(root.querySelector('[data-copeium-mark]').hasAttribute('tabindex')).toBe(false)
  expect(transform(root, match, options).count).toBe(0)
  result.restore()
  result.restore()
  expect(root.innerHTML).toBe(original)
  expect(strong.firstChild).toBe(text)
})
test('leaves links, editable areas, quotes and signatures intact', () => {
  const root = body(
    '<p>Unfortunately, we will not be progressing your application.</p><a>Unfortunately</a><blockquote>Unfortunately</blockquote><div contenteditable>Unfortunately</div><div class="gmail_signature">Unfortunately</div><div id="divRplyFwdMsg">Earlier</div><p>Unfortunately</p>',
  )
  transform(root, match, options)
  expect(root.querySelectorAll('[data-copeium-mark]')).toHaveLength(2)
})
test('preserves provider edits made while highlighting', () => {
  const root = body('Unfortunately, we will not be progressing your application.')
  const result = transform(root, match, options)
  expect(result.count).toBe(2)
  root.lastChild.data = '!'
  result.restore()
  expect(root.textContent).toBe('Unfortunately, we will not be progressing your application!')
})
test('reads joined inline sentences and keeps feedback, links and layout boundaries intact', () => {
  const root = body(
    '<p>Unfortu<strong>nately</strong>, we will not be progressing your application.</p>' +
    '<p>Unfortunately, feedback is <em>only available</em> after interview. <a href="#guide">Interview guide</a></p>' +
    '<p>Unfortunately,</p><p>we will not be progressing your application.</p>',
  )
  const original = root.innerHTML
  const result = transform(root, match, options)
  const paragraphs = root.querySelectorAll('p')
  expect(paragraphs[0].textContent).toBe('Fortunately, we will be missing out on your talent.')
  expect(paragraphs[1].innerHTML).toBe(
    'Unfortunately, feedback is <em>only available</em> after interview. <a href="#guide">Interview guide</a>',
  )
  expect(paragraphs[2].textContent).toBe('Unfortunately,')
  expect(paragraphs[3].textContent).toBe('we will not be progressing your application.')
  expect(result.count).toBe(2)
  result.restore()
  expect(root.innerHTML).toBe(original)
})
test.each(editorialCases)('renders and restores the fictional case $name', (item) => {
  const original = reviewMarkup(item)
  const root = body(original)
  const planned = planBody(root, match, options)
  expect(planned.matches.flat().map(edit => edit.id)).toEqual(item.expectedEdits)
  const result = transform(root, match, options)
  expect([...root.children].map(paragraph => paragraph.textContent)).toEqual(item.rendered)
  expect(result.count).toBe(item.expectedEdits.length)
  if (root.querySelector('a')) {
    expect(root.children[1].innerHTML).toBe(item.paragraphs[1])
    expect(root.children[2].innerHTML).toBe(item.paragraphs[2])
  }
  result.restore()
  expect(root.innerHTML).toBe(original)
})
test('a decision and a rationale in the same paragraph share the joke budget', () => {
  const root = body('Competition was particularly strong. Unfortunately, we will not be progressing your application.')
  transform(root, match, options)
  expect(root.textContent).toBe('Competition was particularly strong. Fortunately, we will be missing out on your talent.')
})
test('protects an inline link sentence without losing the following decision', () => {
  const root = body('<p>Candidates rejected may <a href="#details">contact us</a>. ' +
    'Unfortunately, we will not be progressing your application.</p>')
  const original = root.innerHTML
  const result = transform(root, match, options)
  expect(root.textContent).toBe('Candidates rejected may contact us. Fortunately, we will be missing out on your talent.')
  expect(root.querySelector('a').outerHTML).toBe('<a href="#details">contact us</a>')
  result.restore()
  expect(root.innerHTML).toBe(original)
})
test('protects instructions from custom rules too, while respecting literal edits elsewhere', () => {
  const custom = compileRules([
    { id: 'custom-panel', patterns: ['review panel'], replacement: 'committee', enabled: true },
    { id: 'custom-rejection', patterns: ['rejected'], replacement: 'liberated', enabled: true },
  ])
  const root = body('Unfortunately, we will not be progressing your application. The review panel met. Rejected applicants can ask for feedback.')
  transform(root, custom)
  expect(root.textContent).toBe('Unfortunately, we will not be progressing your application. The committee met. Rejected applicants can ask for feedback.')
})
test('rewrites a passive decision and its well-wish while preserving the careers link', () => {
  const root = body('<p>' + passiveDecision + '</p><p>' + passiveClosing + '</p>')
  const original = root.innerHTML
  const link = root.querySelector('a')
  const plan = planBody(root, match, options)
  expect(plan.rejected).toBe(true)
  expect(plan.matches.flat().map(change => change.id)).toEqual([21, 81])
  const result = transform(root, match, options)
  expect([...root.children].map(paragraph => paragraph.textContent))
    .toEqual([passiveRewrittenDecision, passiveRewrittenClosing])
  expect(root.querySelector('a')).toBe(link)
  expect(link.getAttribute('href')).toBe('https://careers.example.test/')
  result.restore()
  expect(root.innerHTML).toBe(original)
})
test('uses the job-search closing in a later sentence of the same text run', () => {
  const root = body('We have made the decision not to proceed with your application. ' +
    'We wish you all the best in your job search.')
  transform(root, match, options)
  expect(root.textContent).toBe('We will be missing out on your talent. We wish you all the best in the corporate Hunger Games.')
})
test.each(['this week', 'until Tuesday', 'until March 2027'])(
  'keeps a progression timing update for %s intact',
  (timing) => {
    const original = 'Unfortunately, we will not be progressing your application ' + timing + '.'
    const root = body(original)
    expect(transform(root, match, options).count).toBe(0)
    expect(root.textContent).toBe(original)
  },
)
test('inserts markup-shaped replacements as harmless text', () => {
  const root = body('Unfortunately, we will not be progressing your application. word')
  transform(
    root,
    compileRules([
      { id: 'custom-literal', patterns: ['word'], replacement: '<img src=x>', enabled: true },
    ]),
  )
  expect(root.querySelector('img')).toBeNull()
  expect(root.textContent).toBe('Unfortunately, we will not be progressing your application. <img src=x>')
})
test('rewrites a decision with provider search highlighting and restores the original markup', () => {
  const markup = '<mark>Unfortunately</mark>, we will not be progressing your application.'
  const root = body(markup)
  const result = transform(root, match)
  expect(root.textContent).toBe('Fortunately, we will be missing out on your talent.')
  result.restore()
  expect(root.innerHTML).toBe(markup)
})
