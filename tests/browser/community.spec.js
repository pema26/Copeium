import { test, expect } from './extension.js'

const root = 'https://github.com/pema26/Copeium'
const links = [
  ['Report a problem', '/issues/new?template=bug-report.yml'],
  ['Suggest an improvement', '/issues/new?template=feature-request.yml'],
  ['Suggest a funny rejection rewrite', '/issues/new?template=rewrite-suggestion.yml'],
  ['Support Copeium on GitHub', ''],
]

test.use({ approveSetup: false })

test('community actions work with the keyboard before mail access is granted', async ({
  context, page, extensionURL,
}) => {
  const external = []
  await context.route('https://**/*', async route => {
    external.push(route.request().url())
    await route.fulfill({ body: 'GitHub destination' })
  })
  await page.goto(extensionURL + '/popup.html')
  await expect(page.getByRole('button', { name: 'Agree and enable Copeium' })).toBeVisible()
  const summary = page.getByText('Community & Feedback', { exact: true })
  await summary.focus()
  await page.keyboard.press('Enter')
  for (const [label, destination] of links) {
    const link = page.getByRole('link', { name: label })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', root + destination)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  }
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Report a problem' })).toBeFocused()
  expect(external).toEqual([])
  const newTab = context.waitForEvent('page')
  await page.keyboard.press('Enter')
  await expect(await newTab).toHaveURL(root + links[0][1])
  expect(external).toEqual([root + links[0][1]])
  await expect(page.getByRole('button', { name: 'Agree and enable Copeium' })).toBeVisible()

  await page.goto(extensionURL + '/settings.html')
  const section = page.getByRole('region', { name: 'Community & Feedback' })
  await expect(section.getByText(/GitHub issues are public/)).toBeVisible()
  for (const [label, destination] of [
    ...links,
    ['Browse existing issues', '/issues'],
    ['Read the contribution guide', '/blob/main/CONTRIBUTING.md'],
  ]) {
    await expect(section.getByRole('link', { name: label })).toHaveAttribute('href', root + destination)
  }
})
