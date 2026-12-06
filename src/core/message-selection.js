import { decisionEnd } from './replacement-context.js'
import { jobSearchRuleId } from './sentence-context.js'

const supportingRules = new Set([37, 38, 42, 43, 44])
const closingRules = new Set([71, 72])
const toneLeadIns = new Set([1, 2, 3, 11, 12, 13])
const reviewLeadIns = new Set([31, 32, 33, 39])
const reasonTail = /^\s+(?:whose|who|with|because)\b/i
const finalPunctuation = /^[\s.!?]*$/
const decisionTail = /^(?:\s+(?:at this (?:time|stage)|on this occasion|any further|further))*[\s.!?]*$/i
const reportedOrConditional = /\b(?:if|whether|unless|suppose|for example|was told|said|wrote)\b|["“‘]/i

function decisionFit(text, match) {
  const end = decisionEnd(text, match)
  if (end === null || end > match.sentence.end) return null
  const prefix = text.slice(match.sentence.start, match.start)
  if (reportedOrConditional.test(prefix)) return null
  if (!decisionTail.test(text.slice(end, match.sentence.end))) return null
  return end === match.end ? 'complete' : 'application'
}

function isWholeSentence(text, match) {
  return !text.slice(match.sentence.start, match.start).trim() &&
    finalPunctuation.test(text.slice(match.end, match.sentence.end))
}

function reviewFallback(runs, matchesByRun) {
  for (const [index, { text }] of runs.entries()) {
    const matches = matchesByRun[index]
    const review = matches.find(candidate =>
      reviewLeadIns.has(candidate.id) && !text.slice(candidate.sentence.start, candidate.start).trim())
    if (!review) continue

    const decision = matches.find(candidate => candidate.start >= review.end &&
      candidate.sentence === review.sentence &&
      /^[\s,]+$/.test(text.slice(review.end, candidate.start)) &&
      decisionEnd(text, candidate) !== null &&
      reasonTail.test(text.slice(candidate.end, candidate.sentence.end)))
    if (decision) return review
  }
  return undefined
}

export function selectMessageReplacements(runs, match, rejected) {
  const matchesByRun = runs.map(({ text }) => match(text, rejected))
  const selected = new Set()
  const supporting = []
  const jobSearchClosings = []
  let completeDecision
  let applicationDecision
  let fallback
  for (let index = 0; index < runs.length; index++) {
    const { text } = runs[index]
    for (const candidate of matchesByRun[index]) {
      if (typeof candidate.id === 'string') {
        selected.add(candidate)
        continue
      }
      if (candidate.decision) continue
      if (candidate.id === jobSearchRuleId) {
        jobSearchClosings.push({ candidate, index })
        continue
      }

      const fit = decisionFit(text, candidate)
      if (fit === 'complete') completeDecision ??= { candidate, index }
      if (fit === 'application') applicationDecision ??= { candidate, index }
      if (fit || !isWholeSentence(text, candidate)) continue

      if (supportingRules.has(candidate.id)) supporting.push({ candidate, index })
      if (closingRules.has(candidate.id)) {
        fallback ??= candidate
        if (candidate.id === 72 && /\bjob\s+search\b/i.test(candidate.original))
          jobSearchClosings.push({ candidate, index })
      }
    }
  }

  const primary = completeDecision ?? applicationDecision
  if (primary) {
    selected.add(primary.candidate)
    const leadIn = matchesByRun[primary.index].find(candidate =>
      candidate.decision === primary.candidate && toneLeadIns.has(candidate.id))
    if (leadIn) selected.add(leadIn)
    const second = jobSearchClosings.find(({ index, candidate }) =>
      index > primary.index || (index === primary.index &&
        candidate.sentence.start >= primary.candidate.sentence.end)) ??
      supporting.find(({ index }) => index !== primary.index)
    if (second) selected.add(second.candidate)
  } else {
    const single = reviewFallback(runs, matchesByRun) ?? supporting[0]?.candidate ??
      jobSearchClosings[0]?.candidate ?? fallback
    if (single) selected.add(single)
  }

  return matchesByRun.map(matches => matches.filter(candidate => selected.has(candidate)))
}
