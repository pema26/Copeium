import { test, expect } from './extension.js'

test.use({ approveSetup: false })

test('the bundled demo works before consent and stays separate from activity and mailbox settings', async ({
  context, page, extensionURL,
}) => {
  const requests = []
  await context.route('https://**/*', route => {
    requests.push(route.request().url())
    return route.abort()
  })
  await page.goto(extensionURL + '/popup.html')
  const demoPage = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Try a sample rejection' }).click()
  const demo = await demoPage
  const original = demo.getByRole('article', { name: 'Original Mode' })
  const sanity = demo.getByRole('article', { name: 'Sanity Mode' })
  await expect(original).toContainText('Unfortunately, we will not be progressing your application.')
  await expect(sanity).toContainText('Fortunately, we will be missing out on your talent.')
  await expect(sanity).toContainText('the corporate Hunger Games')
  await demo.getByLabel('Sample email').selectOption({ label: 'After an interview' })
  await expect(sanity).toContainText('Fortunately, we cannot afford your greatness.')
  await expect(sanity).toContainText('You can request interview feedback within 14 days.')
  await demo.getByRole('radio', { name: 'Original Mode' }).focus()
  await demo.keyboard.press('Space')
  await expect(sanity).toHaveCount(0)
  await expect(original).toContainText('we will not be offering you a position.')
  expect(await page.evaluate(() => chrome.storage.local.get(null))).toEqual({})
  expect(requests).toEqual([])
  await expect(page.getByRole('button', { name: 'Agree and enable Copeium' })).toBeVisible()
  await demo.getByRole('link', { name: 'Open Settings' }).click()
  await expect(demo.getByRole('link', { name: 'Try a sample rejection' })).toBeVisible()
})
