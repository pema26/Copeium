import { test, expect } from './extension.js'
import manifest from '../../public/manifest.json' with { type: 'json' }

const original = 'Unfortunately, we will not be progressing your application.'
const rewritten = 'Fortunately, we will be missing out on your talent.'
const gmailUrl = 'https://mail.google.com/mail/u/0/'
const outlookUrl = 'https://outlook.live.com/mail/0/inbox/id/example'

test('Gmail transforms a delivered self-send in Inbox and leaves composition and Sent alone', async ({
  context, page,
}) => {
  const self = '<span class="gD" email="reader@example.test">me</span>'
  function card(id, recipient, messageBody) {
    return '<article class="adn" data-legacy-message-id="' + id + '">' +
      '<header class="gE">' + self + recipient + '</header>' +
      '<div class="ii gt"><div><div class="a3s">' + messageBody +
      '</div></div></div></article>'
  }
  await context.route(gmailUrl, route => route.fulfill({
    contentType: 'text/html',
    body: '<main role="main"></main><div contenteditable="true" id="compose">' + original + '</div>',
  }))
  await page.goto(gmailUrl + '#inbox/example')
  const compose = page.locator('#compose')
  await expect(compose).toHaveText(original)
  await expect(compose.locator('[data-copeium-mark]')).toHaveCount(0)
  await page.locator('main').evaluate((main, html) => {
    main.innerHTML = html
  }, card('self', '<span class="g2" email="reader@example.test">me</span>', original) +
     card('outgoing', '<span class="g2" email="other@example.test">Interviewer</span>', original))
  const delivered = page.locator('.a3s').first()
  await expect(delivered).toHaveText(original)
  await compose.evaluate(el => el.remove())
  await expect(delivered).toHaveText(rewritten)
  await expect(delivered.locator('[data-copeium-mark]')).toHaveCount(2)
  await expect(page.locator('.a3s').nth(1)).toHaveText(original)

  const session = await context.newCDPSession(page)
  const isolatedWorlds = []
  session.on('Runtime.executionContextCreated', ({ context }) => {
    if (context.auxData?.type === 'isolated') isolatedWorlds.push(context.id)
  })
  await session.send('Runtime.enable')
  const diagnostics = await Promise.all(isolatedWorlds.map(contextId => session.send('Runtime.evaluate', {
    contextId,
    expression: 'globalThis.copeiumDiagnostics?.()',
    returnByValue: true,
  })))
  const statuses = diagnostics.flatMap(({ result }) => result.value ? [result.value] : [])
  expect(statuses).toEqual([{
    version: manifest.version, host: 'mail.google.com', ready: true,
    enabled: true, mode: 'sanity', supportedView: true, editorOpen: false,
    candidates: 2, readable: 1, rejections: 1, trackableRejections: 1, matchingPhrases: 2, highlightedMessages: 1,
  }])
  await session.detach()

  await page.evaluate(() => { location.hash = '#sent/example' })
  await expect(delivered).toHaveText(original)
  await page.evaluate(() => { location.hash = '#inbox/example' })
  await expect(delivered).toHaveText(rewritten)
})

test('Outlook Web handles one Inbox message without explicit headers and skips ambiguous threads', async ({
  context, page,
}) => {
  const worker = context.serviceWorkers()[0]
  await worker.evaluate(() => chrome.storage.local.set({ prefs: { mailAccess: true } }))
  const achievementCounts = () => worker.evaluate(async () => {
    const { achievements } = await chrome.storage.local.get('achievements')
    return achievements ? [achievements.rejections, achievements.phrases] : []
  })
  await context.route(outlookUrl, route => route.fulfill({
    contentType: 'text/html',
    body: '<main data-app-section="MailReadCompose" aria-label="Reading pane">' +
      '<div id="ConversationReadingPaneContainer"><div data-app-section="ConversationContainer" aria-label="1 messages">' +
      '<div aria-label="Email message"><div id="UniqueMessageBody" role="document" aria-label="Message body">' +
      original + '</div></div></div></div></main>',
  }))
  await page.goto(outlookUrl)
  const body = page.locator('#UniqueMessageBody')
  const thread = page.locator('[data-app-section="ConversationContainer"]')
  await expect(body).toHaveText(rewritten)
  expect(await achievementCounts()).toEqual([])
  await body.evaluate(el => {
    el.closest('[aria-label="Email message"]').dataset.itemId = 'outlook-fixture-id'
  })
  await expect.poll(achievementCounts).toEqual([1, 2])
  await thread.evaluate(el => el.setAttribute('aria-label', '2 messages'))
  await expect(body).toHaveText(original)
  await thread.evaluate(el => el.setAttribute('aria-label', '1 message'))
  await expect(body).toHaveText(rewritten)
  await page.evaluate(() => history.pushState({}, '', '/mail/0/sentitems/id/example'))
  await expect(body).toHaveText(original)
  await page.evaluate(url => history.pushState({}, '', url), outlookUrl)
  await expect(body).toHaveText(rewritten)
  await body.evaluate(el => {
    el.parentElement.insertAdjacentHTML('afterbegin', '<span aria-label="From: You"></span><span aria-label="To: Another account"></span>')
  })
  await expect(body).toHaveText(original)
  expect(await achievementCounts()).toEqual([1, 2])
})

test('Outlook handles the individual Inbox reader and checks direction on direct links', async ({
  context, page,
}) => {
  await context.route(outlookUrl, route => route.fulfill({
    contentType: 'text/html',
    body: '<main role="main" data-app-section="MailReadCompose">' +
      '<article aria-label="Email message"><div aria-label="Message body">' +
      '<div id="UniqueMessageBody" role="document" aria-label="Message body">' +
      original + '</div></div></article></main>',
  }))
  await page.goto(outlookUrl)
  const body = page.locator('#UniqueMessageBody')
  await expect(body).toHaveText(rewritten)
  await page.evaluate(() => history.pushState({}, '', '/mail/0/deeplink/read/example'))
  await expect(body).toHaveText(original)
  await page.locator('article').evaluate(el => {
    el.insertAdjacentHTML('afterbegin',
      '<span aria-label="From: Interview team"></span><span aria-label="To: Example Reader (You)"></span>')
  })
  await expect(body).toHaveText(rewritten)
  await page.locator('[aria-label="From: Interview team"]').evaluate(el => {
    el.setAttribute('aria-label', 'From: Example Reader (You)')
  })
  await expect(body).toHaveText(original)
})

test('Outlook mailbox root recognises a selected Inbox and collapsed recipients', async ({
  context, page, extensionURL,
}) => {
  const mailbox = 'https://outlook.live.com/mail/'
  const incoming = '<div aria-label="Email message">' +
    '<span aria-label="From: Interview team"></span><button aria-label="To: +1 other">+1 other</button>' +
    '<div id="UniqueMessageBody" role="document" aria-label="Message body">' +
    original + '</div></div>'
  await context.route(mailbox, route => route.fulfill({
    contentType: 'text/html',
    body: '<nav><div role="tree">' +
      '<div role="treeitem" aria-label="Inbox" aria-selected="false">Inbox</div>' +
      '<div role="treeitem" aria-label="Sent Items" aria-selected="true">Sent Items</div>' +
      '</div></nav><main role="main" data-app-section="MailReadCompose">' +
      '<div data-app-section="ConversationContainer" aria-label="1 messages">' +
      incoming + '</div></main>',
  }))
  await page.goto(mailbox)
  const body = page.locator('#UniqueMessageBody')
  await expect(body).toHaveText(original)
  const select = (folder) => page.evaluate((name) => {
    for (const item of document.querySelectorAll('[role="treeitem"]'))
      item.setAttribute('aria-selected', String(item.getAttribute('aria-label') === name))
  }, folder)
  await select('Inbox')
  await expect(body).toHaveText(rewritten)
  await expect(body.locator('[data-copeium-mark]').first()).toHaveCSS('color', 'rgb(0, 0, 0)')
  await page.locator('[aria-label="To: +1 other"]').evaluate(recipient => {
    recipient.setAttribute('aria-label', 'To: Example Reader')
    recipient.textContent = 'Example Reader'
  })
  await body.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await expect(body).toHaveText(rewritten)

  const popup = await context.newPage()
  await popup.goto(extensionURL + '/popup.html')
  const check = popup.getByRole('button', { name: 'Check this tab' })
  await expect(check).toBeVisible()
  await page.bringToFront()
  await check.evaluate(button => button.click())
  const diagnostic = popup.locator('.diagnostics')
  await expect(diagnostic).toContainText('"highlightedMessages": 1')
  expect(JSON.parse(await diagnostic.textContent())).toMatchObject({
    version: manifest.version,
    host: 'outlook.live.com',
    mailboxRoot: true,
    inboxView: true,
    readable: 1,
    trackableRejections: 0,
  })
  expect(await diagnostic.textContent()).not.toContain('Interview team')
  expect(await diagnostic.textContent()).not.toContain(original)
  await popup.bringToFront()
  await expect(popup.getByText('Copeium rewrote wording in an open message.')).toBeVisible()
  await expect(popup.getByRole('button', { name: 'Switch to Original Mode' })).toBeVisible()
  await expect(diagnostic).toBeHidden()
  await popup.getByText('Diagnostic details', { exact: true }).click()
  await popup.getByRole('button', { name: 'Copy safe diagnostics' }).click()
  await expect(popup.getByText('Diagnostics copied.', { exact: true })).toBeVisible()
  await context.grantPermissions(['clipboard-read'], { origin: new URL(mailbox).origin })
  await page.bringToFront()
  const copiedReport = await page.evaluate(() => navigator.clipboard.readText())
  expect(JSON.parse(copiedReport)).toEqual(JSON.parse(await diagnostic.textContent()))

  await select('Sent Items')
  await expect(body).toHaveText(original)
  await select('Drafts')
  await expect(body).toHaveText(original)
  await page.locator('nav').evaluate(nav => nav.remove())
  await page.locator('main').evaluate(main => {
    main.insertAdjacentHTML('beforebegin', '<aside data-app-section="MessageList"><h2>Inbox</h2></aside>')
  })
  await expect(body).toHaveText(rewritten)
  await page.locator('h2').evaluate(title => { title.textContent = 'Drafts' })
  await expect(body).toHaveText(original)
  await page.locator('aside').evaluate(async list => {
    list.insertAdjacentHTML('beforeend', '<div role="option"><h3>Inbox</h3></div>')
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  await expect(body).toHaveText(original)
})

test('Outlook recovers after the provider updates formatted message text and body attributes', async ({
  context, page,
}) => {
  const fictional = '<div>Thank you for your application to the vacancy of Studio Assistant at Northbridge.</div>' +
    '<p>After reviewing your application, unfortunately on this occasion you have not been successful.</p>'
  await context.route(outlookUrl, route => route.fulfill({
    contentType: 'text/html',
    body: '<main role="main" data-app-section="MailReadCompose">' +
      '<article aria-label="Email message"><div aria-label="Message body">' +
      '<div id="UniqueMessageBody" role="document" aria-label="Message body">' +
      fictional + '</div></div></article></main>',
  }))
  await page.goto(outlookUrl)
  const body = page.locator('#UniqueMessageBody')
  await expect(body).toContainText('fortunately on this occasion you have successfully avoided us')
  await body.evaluate((message, originalMarkup) => {
    // Simulate a reader refreshing its visible HTML after the initial message paint.
    message.removeAttribute('aria-label')
    message.removeAttribute('role')
    message.innerHTML = originalMarkup
  }, fictional)
  await expect(body).toContainText('fortunately on this occasion you have successfully avoided us')
  const mark = body.locator('[data-copeium-mark]').filter({hasText:/^fortunately$/})
  await mark.evaluate(span => { span.textContent = 'unfortunately' })
  await expect(mark).toHaveText('fortunately')
  await expect(mark).not.toHaveAttribute('title')
  await expect(mark).not.toHaveAttribute('tabindex')
})
