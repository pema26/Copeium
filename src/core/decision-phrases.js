// These patterns are authored in the extension. Imported patterns remain literal.
const refusal =
  "(?:(?:will not|won't) be able to|will not|won't|cannot|can't|are unable to|are not able to|aren't able to|(?:have )?decided not to)"
const stage =
  '(?:the )?(?:next|final) (?:stage|step|round)(?: (?:of|in) (?:the |our )?(?:hiring|recruitment|selection)(?: process)?)?'
const application = 'your (?:job )?(?:application|candidacy)'
const advancement = '(?:advanc(?:e|ing)|progress(?:ing)?)'
const continuation = '(?:mov(?:e|ing) (?:forward|ahead)|continu(?:e|ing)|proceed(?:ing)?)'
const employerRefusal = "(?:we " + refusal + "|we've decided not to)"
const applicantDecision = employerRefusal + ' (?:be )?(?:' +
  advancement + ' ' + application + '(?: (?:any )?further| to ' + stage + ')?|' +
  continuation + ' with ' + application + '(?: (?:to|into) ' + stage + ')?|' +
  '(?:mov(?:e|ing)|tak(?:e|ing)|put(?:ting)?) ' + application + ' (?:forward|further|(?:(?:through|on) )?(?:to|into) ' + stage + '))'
const passiveDecision =
  '(?:(?:(?:the|a) decision (?:has been|was) made|it (?:has been|was) decided|we (?:have )?made (?:the|a) decision) (?:not to|to not) ' +
    '(?:(?:progress|advance) ' + application + '(?: to ' + stage + ')?|' +
    '(?:move (?:forward|ahead)|continue|proceed) with ' + application + '|' +
    'take ' + application + ' (?:forward|further))|' +
    application + " (?:(?:will not|won't|cannot|can't) be|is not being|isn't being) " +
    '(?:(?:progressed|advanced)(?: to ' + stage + ')?|taken (?:forward|further)|' +
    'considered (?:further|for ' + stage + '))|' +
    application + " (?:will not|won't) progress (?:any )?further)"
// "Moving forward" and "decided not to proceed" already have their own jokes.
const keepExistingWording = "(?!we (?:(?:will not|won't) be moving forward|have decided not to proceed)\\b)"
const invitation = '(?:invit(?:e|ing)|ask(?:ing)?) you'
const assessmentDecision = 'we ' + refusal + ' (?:be )?' + invitation + ' to ' + stage
const applicantStage = "you (?:will not|won't|cannot|can't) (?:be )?" +
  '(' + advancement + '|' + continuation + '|go(?:ing)? (?:through|on)) (?:to|into) ' + stage
const interview = '(?:to|for) (?:an? |the )?interview'
const interviewProgress =
  "we (?:unfortunately )?(?:will not|won't) be moving you (?:forward|ahead) (?:in|through) (?:our|the) interview process"
const negativeSelection = "(?:did not|didn't|have not|haven't)"
const shortlist = "(?:we " + negativeSelection + " shortlist you(?: " + interview + ")?|" +
  "you (?:were not|weren't|have not been|haven't been) included (?:on|in) (?:the|our) shortlist(?: for (?:this|the) (?:job|role|position))?)"
const nonselection = '(?:we ' + negativeSelection +
  ' (?:select|choose) you(?: for further consideration| to continue (?:in|with) (?:the|our) (?:hiring|recruitment|selection) process)?|' +
  "you (?:were not|weren't|have not been|haven't been) chosen(?: " + interview + ')?|' +
  'you (?:are|were) no longer under consideration(?: for (?:this|the) (?:job|role|position))?)'
const otherPerson = '(?:another|a different|other|one of (?:the|our) other) (?:candidate|applicant)s?'
const choseAnother =
  "(?:(?:we(?: have|'ve)? (?:decided|chosen|opted) to (?:mov(?:e|ing) (?:forward|ahead|on)|proceed|go|continue) with|" +
  "we(?: have|'ve)? (?:selected|chosen|picked)|we(?: have|'ve)? (?:decided|chosen|opted) to (?:select|choose|advance)) " +
  otherPerson + '(?: for (?:this|the) (?:job|role|position))?|' +
  "we(?: have|'ve)? (?:selected|chosen|picked) someone else for (?:this|the) (?:job|role|position))"
const declinedOffer = 'we ' + refusal +
  ' (?:be )?(?:(?:offer|offering) you (?:a|the) (?:job|role|position)|' +
  '(?:extend|extending|make|making) (?:you )?an offer(?: of employment| for (?:this|the) (?:job|role|position))?)'

function expression(source) {
  return '\\b(?:' + source.replace(/ /g, '\\s+').replace(/'/g, "['’]") + ')\\b'
}

export const applicantDecisionSource = expression(applicantDecision + '|' + passiveDecision)
export const assessmentMismatchRuleId = 54
export const decisionSources = new Map([
  [15, expression('your application (?:is|was|has been) (?:unfortunately )?unsuccessful')],
  [16, expression("you(?:'ve been| have been| were| are) unsuccessful on this occasion")],
  [17, expression(declinedOffer)],
  [20, expression(nonselection)],
  [21, expression(keepExistingWording + applicantDecision + '|' + assessmentDecision + '|' + passiveDecision)],
  [25, expression(applicantStage)],
  [27, expression('we ' + refusal + ' (?:be )?' + invitation + ' ' + interview + '|' + interviewProgress)],
  [28, expression(shortlist)],
  [45, expression(choseAnother)],
  [assessmentMismatchRuleId, expression(
    'there is not(?: yet)? a strong enough alignment between your strengths and those required for success (?:within|in) the roles you selected',
  )],
])
