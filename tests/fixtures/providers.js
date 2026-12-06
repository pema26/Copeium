export const original =
  'Unfortunately, after careful consideration, we will not be progressing your application.'
export const formatted =
  'Unfortunately, after <em>careful</em> consideration, we will not be progressing your application.'
export const rewritten =
  'Fortunately, after careful consideration, we will be missing out on your talent.'
export const passiveDecision =
  'Thank you for your interest in Northbridge Studio. ' +
  'After a thorough review of your experience the decision has been made not to move forward with your candidacy at this time. ' +
  'Please visit <a href="https://careers.example.test/">our careers page</a> for other opportunities.'
export const passiveClosing = 'We wish you success in your job search.'
export const passiveRewrittenDecision =
  'Thank you for your interest in Northbridge Studio. ' +
  'After a thorough review of your experience we will be missing out on your talent at this time. ' +
  'Please visit our careers page for other opportunities.'
export const passiveRewrittenClosing = 'We wish you success in the corporate Hunger Games.'
export const providers = [
  {
    name: 'Gmail',
    url: 'https://mail.google.com/mail/u/0/#inbox/fake-thread',
    item: (id, body, outgoing = false) =>
      '<article class="adn" data-message-id="' +
      id +
      '"><div class="gE"><span class="gD" email="hiring@example.test">Northbridge Studio</span><span class="g2" email="reader@example.test">' +
      (outgoing ? 'Hiring team' : 'me') +
      '</span></div><div class="ii gt"><div class="a3s">' +
      body +
      '</div></div></article>',
    pane: '<main role="main" id="pane"></main>',
    body: '.a3s',
  },
  {
    name: 'Outlook.com',
    url: 'https://outlook.live.com/mail/0/inbox/id/fake-thread',
    item: (id, body, outgoing = false) =>
      '<article data-item-id="' +
      id +
      '"><span aria-label="From: Northbridge Studio"></span><span aria-label="To: ' +
      (outgoing ? 'Hiring team' : 'You') +
      '"></span><div aria-label="Message body">' +
      body +
      '</div></article>',
    pane: '<main id="ReadingPaneContainerId"><div id="pane"></div></main>',
    body: '[aria-label="Message body"]',
  },
]
export const office = {
  ...providers[1],
  name: 'Microsoft 365 Outlook',
  url: 'https://outlook.office.com/mail/inbox/id/fake-thread',
}
