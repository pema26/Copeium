import { hasSentenceSegmentation } from './sentence-context.js'
import { assessmentMismatchRuleId } from './decision-phrases.js'

// These bundled rules change the tone of a decision or satirise its rationale.
export const rulesRequiringDecision = new Set([1, 2, 3, 11, 12, 13, 41])

const decisionRules = new Set([
  15, 16, 17, 18, 19, 20, 21, 23, 26, 27, 28, 29, 30, 45, 48, assessmentMismatchRuleId,
])
const decisionsRequiringApplication = new Set([22, 24])
const applicationSuffix = /^\s+with\s+your\s+(?:job\s+)?(?:application|candidacy)\b/i
const leadIn =
  /^[\s,]*(?:(?:to\s+inform\s+you\s+)?that[\s,]+)?(?:(?:after\s+(?:careful\s+consideration|much\s+deliberation|reviewing\s+your\s+application)|following\s+careful\s+consideration|on\s+this\s+occasion|at\s+this\s+time)[\s,]+)*$/i
const separateStatement =
  /\b(?:(?:and|but|while|although|however)\s+(?:we|you|can|cannot|will|are|only)|feedback|appeals?|deadlines?|extensions?|retake)\b/gi
export function decisionEnd(text, candidate) {
  if (decisionRules.has(candidate.id)) return candidate.end
  if (candidate.id === 25 && !candidate.literal) return candidate.end
  if (decisionsRequiringApplication.has(candidate.id)) {
    const suffix = text.slice(candidate.end, candidate.end + 80).match(applicationSuffix)
    if (suffix) return candidate.end + suffix[0].length
  }
  return null
}

export function hasRequiredApplicationContext(text, candidate) {
  return !decisionsRequiringApplication.has(candidate.id) ||
    decisionEnd(text, candidate) !== null
}

function lastSeparateStatement(segment) {
  let last = -1
  for (const match of segment.matchAll(separateStatement)) last = match.index
  return last
}

// A dependent rewrite borrows context from an already selected decision.
export function matchesWithDecision(text, dependent, selected) {
  const eligible = new Map()
  if (!hasSentenceSegmentation || !dependent.length) return eligible
  const decisions = selected
    .map(candidate => ({ candidate, end: decisionEnd(text, candidate) }))
    .filter(decision => decision.end !== null)
    .sort((a, b) => a.candidate.start - b.candidate.start)
  if (!decisions.length) return eligible

  const separateStatements = new Map()
  let nextDecision = 0
  for (const candidate of [...dependent].sort((a, b) => a.start - b.start)) {
    while (nextDecision < decisions.length && decisions[nextDecision].candidate.start < candidate.start)
      nextDecision++

    const decision = decisions[nextDecision]
    if (!decision) break
    const { sentence } = candidate
    const start = decision.candidate.start
    if (start < candidate.end || decision.end > sentence.end ||
        start - candidate.end > 120 || candidate.start - sentence.start > 120) continue
    if (!leadIn.test(text.slice(sentence.start, candidate.start))) continue
    if (!leadIn.test(text.slice(candidate.end, start))) continue
    if (!separateStatements.has(sentence))
      separateStatements.set(sentence, lastSeparateStatement(text.slice(sentence.start, sentence.end)))
    if (separateStatements.get(sentence) >= decision.end - sentence.start) continue
    eligible.set(candidate, decision.candidate)
  }
  return eligible
}
