import { test, expect } from './extension.js'
import { providers, formatted, rewritten } from '../fixtures/providers.js'

// Simulate the Chrome permission prompt and system tray. Keep actual milestone logic and storage.
function stubNotificationAPIs() {
  const storage = chrome.storage.session
  chrome.permissions.contains = async () => Boolean((await storage.get('notificationGranted')).notificationGranted)
  chrome.permissions.request = async (request) => {
    await storage.set({ notificationGranted: true, notificationRequest: request })
    return true
  }
  chrome.permissions.remove = async () => {
    await storage.remove('notificationGranted')
    return true
  }
  Object.defineProperty(chrome, 'notifications', {
    value: {
      async create(options) {
        const { notifications = [] } = await storage.get('notifications')
        await storage.set({ notifications: [...notifications, options] })
        return 'synthetic-notification'
      },
    },
  })
}

test('desktop notifications require permission and announce new milestones only', async ({ context, page, extensionURL }) => {
  const worker = context.serviceWorkers()[0]
  await worker.evaluate(stubNotificationAPIs)
  await page.addInitScript(stubNotificationAPIs)
  await page.goto(extensionURL + '/settings.html')
  const settings = () => page.evaluate(() => chrome.storage.session.get(null))
  const toggle = page.getByRole('switch', { name: 'Desktop achievement notifications' })
  await expect(toggle).not.toBeChecked()
  await toggle.click()
  await expect(toggle).toBeChecked()
  expect((await settings()).notificationRequest).toEqual({ permissions: ['notifications'] })
  await expect(page.getByRole('button', { name: 'Send test notification' })).toHaveCount(0)
  expect((await settings()).notifications).toBeUndefined()
  await page.getByRole('switch', { name: 'Track achievements' }).click()

  const gmail = providers[0]
  const generic = 'Unfortunately, you have been rejected.'
  await context.route(gmail.url.split('#')[0], route => route.fulfill({
    contentType: 'text/html', body: '<main role="main">' +
      gmail.item('generic-test-id', generic).replace('<div class="ii gt">', '<h2>Recruitment rejection</h2><div class="ii gt">') +
      gmail.item('private-test-id', formatted) + '</main>',
  }))
  const mailbox = await context.newPage()
  await mailbox.goto(gmail.url)
  await expect(mailbox.locator(gmail.body)).toHaveText([generic, rewritten])
  const notices = async () => (await settings()).notifications?.map(item => item.message)
  const welcome = page.locator('.awards li').filter({ hasText: 'Welcome to the Job Market' })
  const sanity = page.locator('.awards li').filter({ hasText: 'Sanity Preserved' })
  await expect(welcome).toContainText('Unlocked')
  await expect(sanity).toContainText('2 / 100 transformed phrases')
  const expected = ['Welcome to the Job Market']
  await expect.poll(notices).toEqual(expected)
  await mailbox.reload()
  await expect(mailbox.locator(gmail.body)).toHaveText([generic, rewritten])
  await expect(sanity).toContainText('2 / 100 transformed phrases')

  // Seed prior progress to exercise the real 100-phrase unlock without opening 49 fixture emails.
  await worker.evaluate(async () => {
    const { achievements } = await chrome.storage.local.get('achievements')
    await chrome.storage.local.set({ achievements: { ...achievements, rejections: 51, phrases: 98 } })
  })
  await expect(sanity).toContainText('98 / 100 transformed phrases')
  await mailbox.locator('main').evaluate((main, html) => main.insertAdjacentHTML('beforeend', html),
    gmail.item('new-recognised-test-id', formatted))
  await expect(sanity).toContainText('Unlocked')
  expected.push('Sanity Preserved')
  await expect.poll(notices).toEqual(expected)
  await toggle.click()
  await expect(toggle).not.toBeChecked()

  const popup = await context.newPage()
  await popup.goto(extensionURL + '/popup.html')
  await popup.getByText('Original Mode', { exact: true }).click()
  await expect(page.locator('.awards li').filter({ hasText: 'Reality Check' })).toContainText('Unlocked')
  expect(await notices()).toEqual(expected)
})
