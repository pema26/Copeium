// Fictional messages. Fix the evaluation examples before tuning the matchers.
const rejection = (id, family, paragraphs, protectedParagraphs = [], keepOriginal = false) =>
  ({ id, family, paragraphs, protectedParagraphs, keepOriginal, rejected: true })
const control = (id, paragraphs) =>
  ({ id, family: 'control', paragraphs, protectedParagraphs: [], keepOriginal: true, rejected: false })

export const developmentCases = [
  rejection('dev-assessment-decline', 'assessment', [
    'The team reviewed your coding exercise for the developer role.',
    'Unfortunately, we are unable to invite you to the next stage of the hiring process.',
    'You can retake the exercise after six months.',
  ], [2]),
  rejection('dev-assessment-no-selection', 'assessment', [
    'After reviewing your assessment for the graduate role, we did not select you for further consideration.',
  ]),
  rejection('dev-assessment-stage', 'assessment', [
    'We assessed your work sample for the analyst position.',
    'You will not be progressing to the next round.',
  ]),
  rejection('dev-interview-other', 'post-interview', [
    'Thank you for attending the interview.',
    'Unfortunately, we have decided to move forward with another candidate.',
  ]),
  rejection('dev-interview-qualified', 'post-interview', [
    'Following the interview, we reviewed the panel notes.',
    'After careful consideration, we have decided to proceed with another candidate whose experience is closer to the role.',
  ]),
  rejection('dev-interview-offer', 'post-interview', [
    'Thank you for meeting the interview panel.',
    'We will not be making you an offer for this position.',
  ]),
  rejection('dev-screen-candidacy', 'screening', [
    'We reviewed your application for the studio role.',
    'We are unable to move ahead with your candidacy.',
  ]),
  rejection('dev-shortlist', 'shortlist', [
    'We reviewed candidates for the warehouse position.',
    'We did not shortlist you for an interview.',
  ]),
  control('dev-assessment-invitation', ['Your application is progressing. We will invite you to the next stage of the selection process.']),
  control('dev-partial-delay', ['We will not be progressing your application until we receive your references.']),
  control('dev-conditional', ['For the role, if you are not selected for an interview, we will contact you.']),
  control('dev-offer', ['We are pleased to offer you the role. We considered several other candidates.']),
  control('dev-reschedule', ['Unfortunately the interviewer is unavailable. We would like to reschedule your interview.']),
  control('dev-closure', ['The vacancy has been withdrawn. Thank you for applying for the role.']),
]

export const evaluationCases = [
  rejection('assessment-final-round', 'assessment', [
    'Your work sample has been reviewed for the design role.',
    'You will not advance to the final round.',
  ]),
  rejection('assessment-no-invite', 'assessment', [
    'We finished scoring your exercise for the technician role.',
    'Unfortunately, we will not be able to invite you to the next step of our selection process.',
  ]),
  rejection('assessment-did-not-select', 'assessment', [
    'Thank you for submitting the exercise for the analyst job.',
    'We did not select you to continue in the selection process.',
  ]),
  rejection('assessment-no-consideration', 'assessment', [
    'The test results were reviewed for the placement role.',
    'You are no longer under consideration for this role.',
  ]),
  rejection('assessment-next-stage', 'assessment', [
    'The hiring panel has reviewed the timed assignment.',
    'We cannot advance your application to the next stage of the recruitment process.',
  ]),
  rejection('assessment-retake', 'assessment', [
    'You will not progress to the next stage, but you may retake the hiring assessment in six months.',
  ], [0], true),
  rejection('interview-other-applicant', 'post-interview', [
    'Thank you for joining the panel interview.',
    'We’ve opted to proceed with one of the other applicants.',
  ]),
  rejection('interview-experience', 'post-interview', [
    'Following careful consideration, we decided to move on with a different applicant whose experience is more closely aligned with the role.',
    'Please contact us for feedback.',
  ], [1]),
  rejection('interview-no-offer', 'post-interview', [
    'Thank you for meeting our interview panel about the analyst position.',
    'We are unable to extend an offer of employment.',
  ]),
  rejection('interview-someone-else', 'post-interview', [
    'The design team appreciated the interview.',
    'After much deliberation, we selected someone else for the role.',
  ]),
  rejection('interview-candidacy', 'post-interview', [
    'The final interview is complete.',
    'Unfortunately, we won’t be moving ahead with your candidacy.',
  ]),
  rejection('interview-offer-and-feedback', 'post-interview', [
    'We will not be offering you a position.',
    'Written feedback is available on request.',
  ], [1]),
  rejection('screen-recruitment', 'screening', [
    'We reviewed your submission for the customer service role.',
    'We are not able to progress your application any further.',
  ]),
  rejection('screen-negative-outcome', 'screening', [
    'Your application for the finance assistant role was reviewed.',
    'Your application has been unsuccessful.',
  ]),
  rejection('screen-no-progression', 'screening', [
    'We reviewed your application for the internship.',
    'We have decided not to continue with your application.',
  ]),
  rejection('shortlist-not-chosen', 'shortlist', [
    'We reviewed the candidates for the office coordinator role.',
    'You were not chosen for an interview.',
  ]),
  rejection('shortlist-not-inviting', 'shortlist', [
    'We have finished compiling the shortlist for this position.',
    'We are unable to invite you for an interview.',
  ]),
  rejection('shortlist-not-included', 'shortlist', [
    'You were not included on the shortlist for the technician role.',
  ]),
  rejection('selection-alternative', 'selection', [
    'We appreciate your interest in the planning position.',
    'We have chosen to advance a different candidate.',
  ]),
  rejection('selection-portal', 'selection', [
    'Your application for the graduate scheme has been reviewed.',
    'Application status: Not selected.',
  ], [], true),
  control('positive-assessment', ['You met the benchmark on the hiring assessment. We are inviting you to the next round.']),
  control('offer-not-before-checks', ['We cannot extend an offer of employment until your references are complete.']),
  control('offered', ['We are delighted to extend an offer of employment for the designer role. We interviewed several other applicants.']),
  control('screening-update', ['After careful consideration, we are still reviewing your application for the analyst role.']),
  control('waiting-for-results', ['We cannot advance your application while we wait for the assessment results.']),
  control('interview-reschedule', ['Unfortunately we need to reschedule your interview for this role. We can offer another appointment.']),
  control('position-closed', ['The recruitment campaign has been cancelled. The position will no longer be filled.']),
  control('deadline-expired', ['The deadline for the graduate scheme has passed. We are unable to offer extensions.']),
  control('conditional-selection', ['If we decide to proceed with another candidate for this position, we will let you know.']),
  control('reported-decision', ['You mentioned that your application was unsuccessful. The recruitment team can help you find the right portal.']),
  control('unrelated-process', ['Our workshop is on hold. We have decided not to proceed with the printing order.']),
  control('unrelated-application', ['We cannot advance your loan application. Please contact your bank for next steps.']),
]
