import { expect, test, type Page } from '@playwright/test'
import { appendFileSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Visual-QA matrix runner: 19 pages x {light, dark} x {375, 768, 1280} x {en, hi, bn} = 342 cells.
// Run:    npm run qa:matrix          (builds, serves the preview, runs this file in the "desktop" project)
// Report: npm run qa:report          (turns e2e/.results/qa-matrix.jsonl into QA_MATRIX.generated.md)
// Each cell checks the things a machine can: no uncaught page error, no console error, a visible
// <main> and a level-1 heading, no horizontal page scroll. Layout *quality* still needs a human
// look at the PNGs this spec writes to e2e/.results/qa/ (set QA_SHOTS=0 to skip screenshots).
const IMAGE = fileURLToPath(new URL('./fixtures/tomato_late_blight.jpg', import.meta.url))
const OUT_DIR = 'e2e/.results'
const OUT = `${OUT_DIR}/qa-matrix.jsonl`
const SHOTS = process.env.QA_SHOTS !== '0'

type PageSpec = { name: string; path: string; auth: boolean; setup?: (page: Page) => Promise<void> }

const PAGES: PageSpec[] = [
  { name: 'Landing', path: '/', auth: false },
  { name: 'Login', path: '/login', auth: false },
  { name: 'Signup', path: '/signup', auth: false },
  { name: 'Onboarding', path: '/welcome', auth: true },
  { name: 'Dashboard', path: '/dashboard', auth: true },
  { name: 'Insights', path: '/insights', auth: true },
  { name: 'Advisory', path: '/advisory', auth: true },
  { name: 'Scan wizard', path: '/scan', auth: true },
  {
    name: 'Analyzing', path: '/scan', auth: true,
    setup: async (page) => {
      await page.locator('input[type="file"]').first().setInputFiles(IMAGE)
      await page.getByRole('button', { name: /^Review/ }).click()
      await page.getByRole('button', { name: 'Analyze', exact: true }).click()
      await expect(page.getByRole('status').first()).toBeVisible()
    },
  },
  { name: 'Result', path: '/scan/result/1', auth: true },
  { name: 'Compare', path: '/compare', auth: true },
  { name: 'History', path: '/history', auth: true },
  { name: 'Library', path: '/library', auth: true },
  { name: 'Fields', path: '/fields', auth: true },
  { name: 'Profile', path: '/profile', auth: true },
  { name: 'Settings', path: '/settings', auth: true },
  { name: 'Help', path: '/help', auth: true },
  { name: 'About', path: '/about', auth: false },
  { name: '404', path: '/this-page-does-not-exist', auth: false },
]
const THEMES = ['light', 'dark'] as const
const WIDTHS = [375, 768, 1280] as const
const LANGS = ['en', 'hi', 'bn'] as const

test.beforeAll(() => {
  mkdirSync(`${OUT_DIR}/qa`, { recursive: true })
  rmSync(OUT, { force: true })
})

async function signIn(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByRole('button', { name: /demo account|डेमो|ডেমো/i }).click()
  await page.locator('form button[type="submit"]').click()
  await expect(page).toHaveURL(/\/(dashboard|welcome)/)
}

for (const spec of PAGES) {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      for (const lang of LANGS) {
        const id = `${spec.name} | ${theme} | ${width} | ${lang}`
        test(id, async ({ page }, testInfo) => {
          test.skip(testInfo.project.name !== 'desktop', 'matrix sets its own viewport; run with --project=desktop')
          const errors: string[] = []
          page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
          page.on('console', (m) => {
            // The service worker and font requests fail by design when offline; ignore network noise only.
            if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`console: ${m.text()}`)
          })
          await page.setViewportSize({ width, height: width < 700 ? 812 : 900 })
          await page.emulateMedia({ colorScheme: theme })
          await page.addInitScript((code) => {
            localStorage.setItem('cropcare-language', JSON.stringify({ state: { language: code }, version: 0 }))
            localStorage.setItem('cropcare-language-code', code)
            localStorage.setItem('cropcare-tour', JSON.stringify({ state: { seen: true }, version: 0 }))
          }, lang)
          if (spec.auth) await signIn(page)
          await page.goto(spec.path)
          if (spec.setup) await spec.setup(page)
          await expect(page.locator('main, [role="main"]').first()).toBeVisible()
          await page.waitForTimeout(spec.name === 'Analyzing' ? 300 : 700)

          const metrics = await page.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            dark: document.documentElement.classList.contains('dark'),
            lang: document.documentElement.lang,
            h1: document.querySelectorAll('h1').length,
          }))
          if (SHOTS) {
            await page.screenshot({ path: `${OUT_DIR}/qa/${spec.name.replace(/\W+/g, '-')}-${theme}-${width}-${lang}.png`, fullPage: true })
          }
          const failures: string[] = []
          if (metrics.overflow > 0) failures.push(`horizontal scroll by ${metrics.overflow}px`)
          if (metrics.dark !== (theme === 'dark')) failures.push(`theme not applied (html.dark=${metrics.dark})`)
          if (metrics.lang !== lang) failures.push(`html lang is "${metrics.lang}"`)
          if (metrics.h1 < 1 && spec.name !== 'Analyzing') failures.push('no <h1>')
          failures.push(...errors)
          appendFileSync(OUT, JSON.stringify({ page: spec.name, theme, width, lang, ok: failures.length === 0, failures }) + '\n')
          expect(failures, id).toEqual([])
        })
      }
    }
  }
}
