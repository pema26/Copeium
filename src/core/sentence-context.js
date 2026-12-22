// Stands in for an inline link without including its label or URL in the text.
export const linkMarker = '\uFFFC'
export const jobSearchRuleId = 81
export const surveyRuleId = 82

const wishing = '(?:(?:we|i)\\s+(?:would\\s+like\\s+to\\s+)?wish\\s+you|wishing\\s+you)'
const jobSearchWish = new RegExp(
  '^\\s*(?:(?:' + wishing + '\\s+)?(?:all\\s+the\\s+best|the\\s+(?:very\\s+)?best|(?:the\\s+)?best\\s+of\\s+luck|good\\s+luck|best\\s+wishes)|' +
    wishing + '\\s+(?:(?:every|much|continued|great)\\s+)?success)\\s+(?:in|with|for|on)\\s+$',
  'i',
)
const wishEnding =
  /^(?:\s+and\s+(?:your\s+)?(?:future\s+)?(?:career|(?:personal\s+and\s+)?professional\s+endeavou?rs|endeavou?rs))?[\s.!]*$/i

const practical =
  /\b(?:feedback|appeal(?:s|ing|ed)?|deadlines?|closing\s+dates?|extensions?|retak(?:es?|ing)|(?:human|manual|independent)\s+review|reconsideration|eligibility|minimum\s+requirements|accommodations?|reasonable\s+adjustments?|privacy\s+(?:policy|notice)|(?:keep|retain)\s+your\s+(?:details|data)|we\s+may\s+contact\s+you|(?:may|can|must)\s+(?:reapply|apply\s+again)|no\s+later\s+than|(?:please|to)\s+(?:reply|respond|contact|click|visit|submit|download|upload|complete|log\s+in))\b/i
const month =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)'
const day = '\\d{1,2}(?:st|nd|rd|th)?'
const calendarDate = new RegExp(
  '\\b(?:' + day + '\\s+' + month + '|' + month + '\\s+(?:' + day + '|20\\d{2})' +
    '|20\\d{2}-\\d{1,2}-\\d{1,2}|\\d{1,2}[/.]\\d{1,2}[/.]\\d{2,4})\\b', 'i',
)
const timing =
  /\b(?:today|tomorrow|(?:this|next)\s+(?:week|month|quarter|year)|(?:on|by|until)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\d{1,2}:\d{2}|\d{1,2}\s*(?:a\.?m\.?|p\.?m\.?)|\d+\s+(?:(?:business|working)\s+)?(?:hours?|days?|weeks?|months?|years?))\b/i
const address = /https?:\/\/|\bwww\.|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i
const surveyInvitation =
  /(?:^\s*|\b(?:please|would like to ask you to|would like you to|invite you to|encourage you to|ask you to|you (?:can|may))\s+)(?:complete|take|fill (?:in|out)|answer)\s+(?:(?:an?|the|this|our)\s+)?(?:(?:short|brief|quick|optional|anonymous)\s+)*$/i
const surveyConditions = /\b(?:required|mandatory|must|need to|have to|do not|don't|if|unless|whether|appeal|eligibility)\b/i

const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('en', { granularity: 'sentence' })
  : null
export const hasSentenceSegmentation = !!segmenter

function sentenceAt(segments, text, offset) {
  const { index, segment } = segments?.containing(offset) ?? { index: 0, segment: text }
  const protectedDetails = segment.includes(linkMarker) ||
    calendarDate.test(segment) || timing.test(segment) || address.test(segment)
  return {
    start: index,
    end: index + segment.length,
    protected: protectedDetails || practical.test(segment),
    surveyAllowed: !!segments && !protectedDetails && !surveyConditions.test(segment.replace(/’/g, "'")),
  }
}

export function contextualCandidates(text, candidates) {
  if (!candidates.length) return []
  const segments = segmenter?.segment(text)
  const eligible = []
  let sentence
  for (const candidate of candidates.sort((a, b) => a.start - b.start)) {
    if (!sentence || sentence.end <= candidate.start)
      sentence = sentenceAt(segments, text, candidate.start)
    if (candidate.id === surveyRuleId) {
      if (!sentence.surveyAllowed || candidate.end > sentence.end ||
        !surveyInvitation.test(text.slice(sentence.start, candidate.start))) continue
    } else if (sentence.protected) continue
    if (candidate.end > sentence.end) {
      if (typeof candidate.id === 'number') continue
      let last = sentence
      while (last.end < candidate.end && !last.protected)
        last = sentenceAt(segments, text, last.end)
      if (last.protected) continue
    }
    if (candidate.id === jobSearchRuleId &&
        (!jobSearchWish.test(text.slice(sentence.start, candidate.start)) ||
         !wishEnding.test(text.slice(candidate.end, sentence.end)))) continue
    eligible.push({ ...candidate, sentence })
  }
  return eligible
}
