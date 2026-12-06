import { test, expect } from './extension.js'
import { providers, original, rewritten } from '../fixtures/providers.js'

test.use({ approveSetup: false })

test('asks before processing mail and selects achievements by default', async ({
  context,
  page,
  extensionURL,
}) => {
  await page.goto(extensionURL + '/popup.html')
  await expect(
    page.getByRole('heading', { name: 'Copeium', exact: true }),
  ).toBeVisible()
  const logo = page.getByRole('img', { name: 'Copeium' })
  await expect.poll(() => logo.evaluate(el => el.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByText('Same rejection. Better wording.')).toHaveCount(0)
  await expect(page.getByRole('switch', { name: 'Track achievements' })).toBeChecked()

  const gmail = providers[0]
  await context.route(gmail.url.split('#')[0], route => route.fulfill({
    contentType: 'text/html',
    body: '<main role="main">' + gmail.item('synthetic-rejection', original) + '</main>',
  }))
  const mailbox = await context.newPage()
  await mailbox.goto(gmail.url)
  const body = mailbox.locator(gmail.body)
  await expect(body).toHaveText(original)
  const stored = () => page.evaluate(() => chrome.storage.local.get(null))
  expect(await stored()).toEqual({})

  await page.getByRole('button', { name: 'Agree and enable Copeium' }).click()
  await expect(body).toHaveText(rewritten)
  const modes = page.getByRole('group', { name: 'Reading Mode' })
  await expect(modes).toHaveCSS('border-top-width', '0px')
  await expect.poll(async () => (await stored()).achievements?.rejections).toBe(1)
  await page.goto(extensionURL + '/settings.html')
  await expect(page.locator('.awards li').filter({ hasText: 'Welcome to the Job Market' })).toContainText('Unlocked')
  const achievements = page.getByRole('switch', { name: 'Track achievements' })
  await achievements.click()
  await expect(achievements).not.toBeChecked()
  await page.reload()
  await expect(achievements).not.toBeChecked()
  await mailbox.locator('main').evaluate((main, card) => main.insertAdjacentHTML('beforeend', card),
    gmail.item('another-rejection', original))
  await expect(body.nth(1)).toHaveText(rewritten)
  expect((await stored()).achievements.rejections).toBe(1)
})
