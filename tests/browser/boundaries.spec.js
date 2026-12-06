import { test, expect } from './extension.js'
import { providers, formatted, original, rewritten } from '../fixtures/providers.js'

for (const [provider, search, open] of [
  [providers[0], '#search/unfortunately', '#search/unfortunately/fake-thread'],
  [providers[1], '/mail/0/search', '/mail/0/search/id/fake-thread'],
]) {
  test(provider.name + ' rewrites a received result opened from search', async ({ context, page }) => {
    const url = new URL(search, provider.url)
    await context.route(url.href.split('#')[0], route => route.fulfill({
      contentType: 'text/html',
      body: '<form role="search"><input name="q" id="topSearchInput" aria-label="Search mail" value="unfortunately"></form><output></output>' +
        '<div id="results"><strong>Unfortunately, an update</strong><p>' + original + '</p></div>' +
        '<button id="open">Open result</button>' + provider.pane,
    }))
    await page.goto(url.href)
    await page.locator('form').evaluate(form => {
      form.onsubmit = event => {
        event.preventDefault()
        document.querySelector('output').textContent = form.elements.q.value
      }
    })
    const field = page.getByRole('textbox', { name: 'Search mail' })
    await field.fill('fortunately')
    await field.press('Enter')
    await expect(page.locator('output')).toHaveText('fortunately')
    await field.fill('unfortunately')
    await page.locator('#open').evaluate((button, { open, html }) => {
      button.onclick = () => {
        history.pushState({}, '', open)
        document.getElementById('pane').innerHTML = html
      }
    }, { open, html: provider.item('received', formatted) + provider.item('sent', formatted, true) })
    await page.getByRole('button', { name: 'Open result' }).click()
    await expect(page.locator(provider.body)).toHaveText([rewritten, original])
    await expect(page.locator('#results p')).toHaveText(original)
    await expect(page.locator('#results strong')).toHaveText('Unfortunately, an update')
    await expect(field).toHaveValue('unfortunately')
  })
}

for (const provider of providers) {
  test(provider.name + ' skips opaque frames, draft routes and ambiguous headers', async ({ context, page }) => {
    const url = provider.url
    await context.route('**/*', route => route.fulfill({
      contentType:'text/html',
      body:provider.pane.replace('id="pane">','id="pane">' + provider.item('received', formatted)) +
        '<iframe srcdoc="<p>Unfortunately</p>"></iframe>',
    }))
    await page.goto(url)
    const message = page.locator(provider.body).first()
    await expect(message).toHaveText(rewritten)
    await expect(page.frameLocator('iframe').locator('p')).toHaveText('Unfortunately')
    const retained = await message.evaluate(async body => {
      const mark = body.querySelector('[data-copeium-mark]')
      const header = body.closest('article').querySelector('.gE,[aria-label^="From:"]')
      header.setAttribute('aria-label', 'From: Northbridge Recruiting')
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return mark === body.querySelector('[data-copeium-mark]')
    })
    expect(retained).toBe(true)
    const route = provider === providers[0] ? '#drafts/local-fixture' : '/mail/0/drafts/id/local-fixture'
    await page.evaluate(path => history.pushState({}, '', path), route)
    await expect(message).toHaveText(original)
    await page.evaluate(path => history.pushState({}, '', path), url)
    await expect(message).toHaveText(rewritten)
    const recipient = page.locator('.g2,[aria-label="To: You"]').first()
    await recipient.evaluate(el => el.remove())
    await expect(message).toHaveJSProperty('innerHTML', formatted)
  })
}
test('reused Gmail body releases existing highlights when its reading class is removed', async ({context,page}) => {
  const gmail = providers[0]
  await context.route('**/*', route => route.fulfill({contentType:'text/html',body:'<main role="main">'+gmail.item('one',formatted)+'</main>'}))
  await page.goto(gmail.url)
  await expect(page.locator('.a3s')).toHaveText(rewritten)
  await page.locator('.a3s').evaluate(body => {body.className = 'recycled'})
  await expect(page.locator('.recycled')).toHaveJSProperty('innerHTML',formatted)
})
