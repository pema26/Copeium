export const editorialCases = [
  {
    name: 'Crowded rejection',
    paragraphs: [
      'Thank you for taking the time to apply.',
      'Unfortunately, after careful consideration, we will not be progressing your application.',
      'Please consider future opportunities.',
      'Best of luck with your job search.',
    ],
    expectedEdits: [1, 21, 72],
    rendered: [
      'Thank you for taking the time to apply.',
      'Fortunately, after careful consideration, we will be missing out on your talent.',
      'Please consider future opportunities.',
      'Good luck in the corporate Hunger Games.',
    ],
  },
  {
    name: 'Appeal and reapplication',
    paragraphs: [
      'Unfortunately, we will not be progressing your application.',
      'Candidates rejected after the assessment can <a href="#review">request a review</a> within 10 business days.',
      'We encourage you to apply again on 12 March.',
      'Unfortunately, we cannot provide feedback.',
    ],
    expectedEdits: [1, 21],
    rendered: [
      'Fortunately, we will be missing out on your talent.',
      'Candidates rejected after the assessment can request a review within 10 business days.',
      'We encourage you to apply again on 12 March.',
      'Unfortunately, we cannot provide feedback.',
    ],
  },
  {
    name: 'Specific role with a trailing clause',
    paragraphs: [
      'We are unable to offer you the role of laboratory assistant.',
      'Best of luck with your job search.',
    ],
    expectedEdits: [72],
    rendered: [
      'We are unable to offer you the role of laboratory assistant.',
      'Good luck in the corporate Hunger Games.',
    ],
  },
  {
    name: 'Distinct second joke',
    paragraphs: [
      'We will not be inviting you for an interview.',
      'Competition was particularly strong.',
      'We wish you every success.',
    ],
    expectedEdits: [27, 42],
    rendered: [
      'We are intimidated by your interview skills.',
      'Our decision-making was particularly weak.',
      'We wish you every success.',
    ],
  },
  {
    name: 'Decision and retake instruction in one sentence',
    paragraphs: [
      'Regrettably, you have not been shortlisted, but you can retake the assessment in 30 days.',
    ],
    expectedEdits: [],
    rendered: [
      'Regrettably, you have not been shortlisted, but you can retake the assessment in 30 days.',
    ],
  },
]

export const reviewMarkup = (item) => item.paragraphs.map(text => '<p>' + text + '</p>').join('')
