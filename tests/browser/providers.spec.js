import { test, expect } from './extension.js'
import {
  original,
  formatted,
  rewritten,
  providers,
  office,
  passiveDecision,
  passiveClosing,
  passiveRewrittenDecision,
  passiveRewrittenClosing,
} from '../fixtures/providers.js'

const feedback = ' Unfortunately, we can only provide feedback after an interview.' +
  ' Candidates rejected after assessment can request human review within 10 days.'
const assessment = 'Thank you for completing our hiring assessment. ' +
  'Unfortunately, we will not be able to invite you to the <em>next</em> stage of our selection process. ' +
  'You may retake the assessment in six months.'
const rewrittenAssessment = 'Thank you for completing our hiring assessment. ' +
  'Fortunately, we will be missing out on your talent. You may retake the assessment in six months.'

for (const provider of [...providers, office]) {
  test(
    provider.name +
      ' inbound thread, dynamic content, modes, replies and local preferences',
    async ({ context, page, extensionURL }) => {
      const requests = []
      await context.route('**/*', (route) => {
        if (route.request().url() === provider.url.split('#')[0])
          return route.fulfill({
            contentType: 'text/html',
            body:
              '<!doctype html><style>.a3s span,[aria-label="Message body"] span{color:white!important}</style><body>' +
              provider.pane.replace(
                'id="pane">',
                'id="pane">' +
                  provider.item('one', formatted + feedback) +
                  provider.item('two', formatted, true),
              ) +
              '<div id="sidebar">Unfortunately</div><button aria-label="Reply">Reply</button></body>',
          })
        if (/^https?:/.test(route.request().url())) {
          requests.push(route.request().url())
          return route.abort()
        }
        return route.continue()
      })
      await page.goto(provider.url)
      const messages = page.locator(provider.body)
      await expect(messages.first()).toHaveText(rewritten + feedback)
      const replacement = messages.first().locator('[data-copeium-mark]').first()
      await expect(replacement).toHaveCSS('color', 'rgb(0, 0, 0)')
      await expect(replacement).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(messages.nth(1)).toHaveText(original)
      await expect(page.locator('#sidebar')).toHaveText('Unfortunately')
      const popup = await context.newPage()
      await popup.goto(extensionURL + '/popup.html')
      await expect(popup.getByRole('switch', { name: 'Match email text colour' })).toHaveCount(0)
      await expect(popup.getByText('Reveal original wording')).toHaveCount(0)
      await expect(replacement).toHaveCSS('color', 'rgb(0, 0, 0)')
      await popup.getByText('Original Mode', { exact: true }).click()
      await expect(messages.first()).toHaveJSProperty('innerHTML', formatted + feedback)
      await popup.getByText('Sanity Mode', { exact: true }).click()
      await expect(messages.first()).toHaveText(rewritten + feedback)
      await popup.getByRole('switch', { name: 'Extension enabled' }).click()
      await expect(messages.first()).toHaveJSProperty('innerHTML', formatted + feedback)
      await popup.reload()
      await expect(
        popup.getByRole('switch', { name: 'Extension enabled' }),
      ).not.toBeChecked()
      await popup.getByRole('switch', { name: 'Extension enabled' }).click()
      await page
        .locator('#pane')
        .evaluate(
          (pane, html) => pane.insertAdjacentHTML('beforeend', html),
          provider.item('three', assessment),
        )
      await expect(messages.nth(2)).toHaveText(rewrittenAssessment)
      const passiveMarkup = '<p>' + passiveDecision + '</p><p>' + passiveClosing + '</p>'
      await page.locator('#pane').evaluate(
        (pane, html) => pane.insertAdjacentHTML('beforeend', html),
        provider.item('four', passiveMarkup),
      )
      await expect(messages.nth(3).locator('p')).toHaveText([
        passiveRewrittenDecision,
        passiveRewrittenClosing,
      ])
      await expect(messages.nth(3).getByRole('link')).toHaveAttribute('href', 'https://careers.example.test/')
      await popup.getByText('Original Mode', { exact: true }).click()
      await expect(messages.nth(3)).toHaveJSProperty('innerHTML', passiveMarkup)
      await popup.getByText('Sanity Mode', { exact: true }).click()
      await expect(messages.nth(3).locator('p').last()).toHaveText(passiveRewrittenClosing)
      await page.evaluate((selector) => {
        document.querySelector('button').onclick = () => {
          const draft = document.createElement('div')
          draft.contentEditable = 'true'
          draft.id = 'draft'
          draft.textContent = document.querySelector(selector).textContent
          document.body.append(draft)
        }
      }, provider.body)
      await page.getByRole('button', { name: 'Reply' }).click()
      await expect(page.locator('#draft')).toHaveText(original + feedback)
      await expect(messages.first()).toHaveText(original + feedback)
      await page.locator('#draft').evaluate((el) => el.remove())
      await expect(messages.first()).toHaveText(rewritten + feedback)
      await page.emulateMedia({ colorScheme: 'dark' })
      await page.locator('html').evaluate((root) => {
        root.style.colorScheme = 'light dark'
        root.style.color = '#e8eaed'
      })
      await expect(replacement).toHaveCSS('color', 'rgb(232, 234, 237)')
      const nextStage = messages.nth(2).locator('em')
      await nextStage.evaluate(el => { el.style.color = 'rgb(97, 156, 202)' })
      await expect(nextStage.locator('[data-copeium-mark]')).toHaveCSS('color', 'rgb(97, 156, 202)')
      await popup.emulateMedia({ colorScheme: 'dark' })
      await expect(popup.locator('body')).toHaveCSS(
        'background-color',
        'rgb(23, 35, 30)',
      )
      expect(requests).toEqual([])
    },
  )
}
