import { applicantDecisionSource, assessmentMismatchRuleId, decisionSources } from './decision-phrases.js'

const recruitment =
  /\b(?:applicants?|candidacy|candidates?|hiring|recruitment|interview|job|role|position|shortlist(?:ed)?|vacancy|selection process|graduate (?:programme|program|scheme)|training contract|industrial placement|application (?:for|to) (?:the|our|work))\b/i
const sensitive =
  /\b(?:security alert|verification code|password reset|bank account|credit card|loan|mortgage|insurance claim|patient|diagnosis|prescription|medical records?|transaction)\b/i
const continuing =
  /\b(?:reschedul\w*|another appointment|alternative (?:time|date)|we (?:would like to|are pleased to|will) invite you (?:to|for) (?:an? |the )?interview|(?:pleased|delighted|excited|happy) to (?:offer you|(?:extend|make) (?:you )?an offer))\b/i
const conditionalOrReported =
  /\b(?:if|unless|whether|suppose|in case|(?:you|they) (?:said|mentioned|wrote|told us))\b/i
const temporary =
  /\b(?:until|unless|pending|without|while (?:we|the)|(?:this|next) (?:week|month|quarter|year)|today|tomorrow)\b/i
const otherOutcomes =
  /\b(?:your application (?:is|was|has been) (?:declined|rejected)|you (?:were (?:unfortunately )?not|weren't|have (?:unfortunately )?not been|haven't been) (?:successful|selected|shortlisted)|we have decided to pursue other candidates|we are not able to advance you to the next round|we regret to inform you that we (?:do not|don't) have a suitable opportunity for you at this time|application status\s*:\s*not selected)\b/i
const finalApplicationOutcome = /\bthe outcome of your application is final\b/i
const applicationDecisions = new RegExp(applicantDecisionSource, 'giu')
const hiringDecisions = new RegExp(
  [applicantDecisionSource, otherOutcomes.source, ...[...decisionSources]
    .filter(([id]) => id !== assessmentMismatchRuleId)
    .map(([, source]) => source)].join('|'), 'giu',
)
const finalisedHiringDecisions = new RegExp(
  hiringDecisions.source + '|' + decisionSources.get(assessmentMismatchRuleId), 'giu',
)

export function classify(text) {
  const original = text.replace(/’/g, "'").replace(/[^\S\r\n]+/g, ' ')
  if (sensitive.test(original) || continuing.test(original)) return false
  let patterns = applicationDecisions
  if (recruitment.test(original)) {
    patterns = finalApplicationOutcome.test(original) ? finalisedHiringDecisions : hiringDecisions
  }
  for (const decision of original.matchAll(patterns)) {
    const start = decision.index
    const end = start + decision[0].length
    const prefix = original.slice(Math.max(0, start - 180), start).split(/[.!?;\n]/).at(-1)
    const suffix = original.slice(end, end + 160).replace(/^\s*,\s*/, '').split(/[,;.!?\n]/, 1)[0]
    if (!conditionalOrReported.test(prefix) && !temporary.test(suffix)) return true
  }
  return false
}
