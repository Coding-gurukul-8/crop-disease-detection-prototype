import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Real-browser axe audit. Unlike the jsdom tests this one can compute colour contrast, so it also
// covers the "color-contrast" rule in both themes. Only serious/critical findings fail the test.
const PAGES = [
  { name: 'landing', path: '/', auth: false },
  { name: 'login', path: '/login', auth: false },
  { name: 'dashboard', path: '/dashboard', auth: true },
  { name: 'scan', path: '/scan', auth: true },
  { name: 'result', path: '/scan/result/1', auth: true },
  { name: 'history', path: '/history', auth: true },
  { name: 'profile', path: '/profile', auth: true },
] as const

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Use demo account' }).click()
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(/\/dashboard/)
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe in a real browser (${scheme} theme)`, () => {
    test.use({ colorScheme: scheme })

    for (const target of PAGES) {
      test(`${target.name}: no serious or critical violations`, async ({ page }) => {
        if (target.auth) await signIn(page)
        await page.goto(target.path)
        await expect(page.locator('main, [role="main"]').first()).toBeVisible()
        await page.waitForLoadState('networkidle')

        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        const blocking = results.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
        expect(blocking).toEqual([])
      })
    }
  })
}
