import { test as base, expect, chromium } from '@playwright/test'
import { resolve } from 'node:path'

export const test = base.extend({
  approveSetup: [true, { option: true }],
  context: async ({ approveSetup }, use) => {
    const directory = resolve('dist')
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      headless: true,
      args: [
        '--disable-extensions-except=' + directory,
        '--load-extension=' + directory,
      ],
    })
    try {
      if (approveSetup) {
        const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
        await worker.evaluate(() => chrome.storage.local.set({
          prefs: { mailAccess: true, achievements: false },
        }))
      }
      await use(context)
    } finally {
      await context.close()
    }
  },
  extensionURL: async ({ context }, use) => {
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent('serviceworker'))
    await use('chrome-extension://' + new URL(worker.url()).host)
  },
})
export { expect }
