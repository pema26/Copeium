import { test, expect } from './extension.js'
import { providers, formatted } from '../fixtures/providers.js'
import { readFile } from 'node:fs/promises'
const gmail = providers[0]
test('custom rules, import/export, opt-in deduplication, resets and local-only storage', async ({
  context,
  page,
  extensionURL,
}) => {
  const out = []
  await context.route('**/*', (route) => {
    if (route.request().url() === gmail.url.split('#')[0])
      return route.fulfill({
        contentType: 'text/html',
        body:
          '<main role="main">' +
          gmail.item('private-test-id', formatted + '<p>Sincerely yours</p>') +
          '</main>',
      })
    if (/^https?:/.test(route.request().url())) {
      out.push(route.request().url())
      return route.abort()
    }
    return route.continue()
  })
  await page.goto(extensionURL + '/settings.html')
  await expect(page.getByRole('heading', { name: 'About Copeium' })).toBeVisible()
  await page.getByText('Dictionary examples', { exact: true }).click()
  await expect(page.getByText('the council has convened', { exact: false })).toBeVisible()
  await page.getByText('Limitations', { exact: true }).click()
  await expect(page.getByText('The standalone Outlook app', { exact: false })).toBeVisible()
  const mailbox = await context.newPage()
  await mailbox.goto(gmail.url)
  await expect(mailbox.locator('.a3s')).toContainText('Fortunately')
  const stored = () => page.evaluate(() => chrome.storage.local.get(null))
  expect(await stored()).toEqual({ prefs: { mailAccess: true, achievements: false } })
  await page.getByRole('button', { name: 'Add custom rule' }).click()
  await page
    .getByLabel('Matching phrases, one per line')
    .fill('sincerely yours')
  await page.getByLabel('Replacement', { exact: true }).fill('<b>coping</b>')
  await page.getByRole('button', { name: 'Save rule' }).click()
  await expect(mailbox.locator('.a3s')).toContainText('<b>coping</b>')
  await expect(mailbox.locator('.a3s b')).toHaveCount(0)
  await page.getByText('Browse rules', { exact: false }).click()
  await page.getByRole('searchbox').fill('sincerely')
  await page.locator('.rules input').click()
  await expect(page.locator('.rules input')).not.toBeChecked()
  await expect(mailbox.locator('.a3s')).toContainText('Sincerely yours')
  const download = page.waitForEvent('download')
  await page
    .getByRole('button', { name: 'Export dictionary', exact: true })
    .click()
  const backup = await download
  expect(backup.suggestedFilename()).toBe('copeium-dictionary.json')
  const backupData = await readFile(await backup.path())
  const exported = JSON.parse(backupData)
  expect(exported.customRules).toHaveLength(1)
  expect(exported.disabledRules).toEqual([exported.customRules[0].id])
  const input = page.locator('input[type=file]')
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":8}'),
  })
  await expect(page.getByRole('alert')).toContainText('version 1')
  expect((await stored()).prefs.customRules).toHaveLength(1)
  await page.locator('.rules input').click()
  await expect(mailbox.locator('.a3s')).toContainText('<b>coping</b>')
  await input.setInputFiles({
    name: backup.suggestedFilename(),
    mimeType: 'application/json',
    buffer: backupData,
  })
  await page.getByRole('button', { name: 'Apply import' }).click()
  await expect(mailbox.locator('.a3s')).toContainText('Sincerely yours')
  await expect(page.locator('.rules input')).not.toBeChecked()
  await input.setInputFiles({
    name: 'valid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ version: 1, customRules: [], disabledRules: [1] }),
    ),
  })
  await page.getByRole('button', { name: 'Apply import' }).click()
  await expect(mailbox.locator('.a3s')).toContainText(
    'Unfortunately, after careful consideration, we will be missing out on your talent.',
  )
  await page.getByRole('switch', { name: 'Record statistics' }).click()
  await page.getByRole('switch', { name: 'Track achievements' }).click()
  await expect
    .poll(async () => (await stored()).achievements?.rejections)
    .toBe(1)
  await mailbox.reload()
  await expect(mailbox.locator('.a3s')).toContainText('we will be missing out on your talent')
  const popup = await context.newPage()
  await popup.goto(extensionURL + '/popup.html')
  await popup.getByText('Original Mode', { exact: true }).click()
  await expect(
    page.locator('.awards li').filter({ hasText: 'Reality Check' }),
  ).toContainText('Unlocked')
  const snapshot = await stored()
  expect(snapshot.statistics.rejections).toBe(1)
  expect(snapshot.statistics.phrases).toBe(1)
  for (const value of [
    'private-test-id',
    'sincerely yours',
    'example.test',
    'Northbridge',
    'careful consideration',
  ])
    expect(JSON.stringify(snapshot)).not.toContain(value)
  await page.getByRole('button', { name: 'Restore default settings…' }).click()
  await page
    .getByRole('button', { name: 'Restore defaults', exact: true })
    .click()
  await expect(
    page.getByRole('switch', { name: 'Record statistics' }),
  ).not.toBeChecked()
  await page.getByRole('button', { name: 'Reset activity…' }).click()
  await page.getByRole('button', { name: 'Erase activity' }).click()
  await expect.poll(async () => Object.keys(await stored())).toEqual(['prefs'])
  expect(out).toEqual([])
})
