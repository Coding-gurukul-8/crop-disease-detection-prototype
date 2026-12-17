import { expect, test, type Locator, type Page } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const IMAGE = fileURLToPath(new URL('./fixtures/tomato_late_blight.jpg', import.meta.url))
const NEW_LOCATION = 'Nashik, Maharashtra'

async function shot(page: Page, project: string, name: string): Promise<void> {
  await page.screenshot({ path: `e2e/screenshots/${project}-${name}.png`, fullPage: true })
}

/** The custom Select renders its label in a <span> next to the trigger button. */
function selectTrigger(page: Page, label: string): Locator {
  return page.locator('span', { hasText: new RegExp(`^${label}$`) }).locator('xpath=..').getByRole('button').first()
}

/** Logout lives in the avatar's account menu on every viewport (the phone hamburger holds page links only). */
/** Guards the 375px fix: a navbar wider than the phone used to widen the whole page. */
async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

async function logOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('button', { name: 'Log out' }).click()
}

// Replays DEMO_SCRIPT.md: login > scan > result > history filter > profile edit > logout.
test('DEMO_SCRIPT smoke walkthrough', async ({ page }, testInfo) => {
  const project = testInfo.project.name
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))

  // 1. Log in with the demo account
  await page.goto('/login')
  await page.getByRole('button', { name: 'Use demo account' }).click()
  await shot(page, project, '01-login')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
  await expect(page.getByRole('main')).toBeVisible()
  await expectNoHorizontalScroll(page)
  await shot(page, project, '02-dashboard')

  // 2. Scan the bundled test image
  await page.goto('/scan')
  await page.locator('input[type="file"]').first().setInputFiles(IMAGE)
  await page.getByRole('button', { name: /^Review/ }).click()
  await expectNoHorizontalScroll(page)
  await shot(page, project, '03-scan-review')
  await page.getByRole('button', { name: 'Analyze', exact: true }).click()

  // 3. Result (the mock reads the file name: "late_blight" resolves to Tomato, Late Blight)
  await expect(page).toHaveURL(/\/scan\/result\/\d+/, { timeout: 30_000 })
  await expect(page.getByRole('heading', { level: 1, name: /late blight/i })).toBeVisible()
  await expect(page.getByText('Was this correct?')).toBeVisible()
  await shot(page, project, '04-result')

  // 4. History: filter by crop, then sort by confidence
  await page.goto('/history')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await selectTrigger(page, 'Crop').click()
  await page.getByRole('option', { name: 'Tomato' }).click()
  await expect(page.getByRole('listbox')).toBeHidden()
  await page.getByRole('button', { name: /confidence/i }).first().click()
  // Desktop shows a table and phones a card list; the disease name is a link in both.
  await expect(page.getByRole('link', { name: /late blight/i }).first()).toBeVisible()
  await expectNoHorizontalScroll(page)
  await shot(page, project, '05-history-filtered')

  // 5. Profile: edit the location
  await page.goto('/profile')
  await page.getByRole('button', { name: 'Edit Profile' }).click()
  await page.getByLabel('Location (optional)').fill(NEW_LOCATION)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText(NEW_LOCATION).first()).toBeVisible()
  await expectNoHorizontalScroll(page)
  await shot(page, project, '06-profile-edited')

  // 6. Log out
  await logOut(page)
  await expect(page).not.toHaveURL(/\/(profile|dashboard)/)
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/login/)
  await shot(page, project, '07-logged-out')

  expect(pageErrors).toEqual([])
})
