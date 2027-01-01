import { test, expect } from '@playwright/test'

// Scenario C encoded: cash=400K, burn=45K → 8.9 months runway
const SCENARIO_C_ENCODED = btoa(JSON.stringify({
  version: 1,
  activeTab: 'runway',
  currency: 'USD',
  company: { preMoney: 8_000_000, founderOwnershipPct: 75 },
  fundingSources: [],
  runway: { cashOnHand: 400_000, monthlyBurn: 45_000, monthlyInflows: 0, pendingAwardAmount: 0, pendingTiming: 'uncertain' },
}))

// Scenario E encoded: cash=150K, burn=45K, award=275K, timing=6-12 → CASH_OUT_BEFORE_AWARD
const SCENARIO_E_ENCODED = btoa(JSON.stringify({
  version: 1,
  activeTab: 'runway',
  currency: 'USD',
  company: { preMoney: 8_000_000, founderOwnershipPct: 75 },
  fundingSources: [],
  runway: { cashOnHand: 150_000, monthlyBurn: 45_000, monthlyInflows: 0, pendingAwardAmount: 275_000, pendingTiming: '6-12' },
}))

test.describe('Runway tab: URL-loaded scenarios', () => {
  test('Scenario C: shows 8.9 months runway from URL state', async ({ page }) => {
    await page.goto(`/?model=${SCENARIO_C_ENCODED}`)
    await expect(page.getByText(/8\.9/)).toBeVisible({ timeout: 5000 })
  })

  test('Scenario E: shows CASH_OUT_BEFORE_AWARD warning from URL state', async ({ page }) => {
    await page.goto(`/?model=${SCENARIO_E_ENCODED}`)
    await expect(page.getByText(/cash out before/i)).toBeVisible({ timeout: 5000 })
  })
})

test.describe('Runway tab: navigation', () => {
  test('switches to Runway tab and shows input fields', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Runway/i }).click()
    await expect(page.getByText(/Cash on hand/i)).toBeVisible()
    await expect(page.getByText(/Monthly burn/i)).toBeVisible()
  })
})

test.describe('Runway tab: typed and pasted values', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Runway/i }).click()
  })

  test('money fields group digits and reject an ambiguous paste', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const burn = page.getByLabel('Monthly burn')
    await burn.fill('')
    await burn.pressSequentially('45000.75')
    await burn.blur()
    await expect(burn).toHaveValue('$45,001')
    await page.evaluate(() => navigator.clipboard.writeText('1.200,50'))
    await burn.selectText()
    await burn.press('ControlOrMeta+v')
    await expect(page.getByRole('alert').filter({ hasText: 'was not pasted' })).toBeVisible()
    await expect(burn).toHaveValue('$45,001')
  })

  test('8.5 months is an error', async ({ page }) => {
    const receipt = page.getByLabel('Expected cash receipt month')
    await receipt.pressSequentially('8.5')
    await receipt.blur()
    await expect(receipt).toHaveValue('8.5')
    await expect(page.getByRole('alert').filter({ hasText: 'whole number of months' })).toBeVisible()
  })

  test('award timing dropdown updates the scenario', async ({ page }) => {
    await page.getByRole('button', { name: /^Expected timing/ }).click()
    await page.getByRole('menuitemradio', { name: '3–6 months' }).click()
    await expect(page.getByText('If award arrives in ~4.5 months')).toBeVisible()
  })
})

test('explanations open and close as an FAQ', async ({ page }) => {
  await page.goto('/?s=tr')
  const question = page.getByRole('button', { name: 'How is runway calculated?' })
  const formula = page.getByText('Runway = cash / (burn - inflows).')
  await expect(formula).toHaveCount(0)
  await question.click()
  await expect(formula).toBeVisible()
  await question.click()
  await expect(formula).toHaveCount(0)
})

test('a changed figure counts through the values in between', async ({ page }) => {
  await page.goto('/?s=tr')
  const figure = page.locator('.result-card', { hasText: 'Capital needed: 18 months' }).locator('.result-card__value')
  await expect(figure).toHaveText('$410K')
  const seen = figure.evaluate(el => new Promise<string[]>(resolve => {
    const values: string[] = []
    new MutationObserver(() => values.push(el.textContent ?? '')).observe(el, { childList: true, subtree: true, characterData: true })
    setTimeout(() => resolve(values), 1500)
  }))
  await page.getByLabel('Monthly burn').fill('60000')
  const values = await seen
  expect(new Set(values).size).toBeGreaterThan(5)
  expect(values.at(-1)).toBe('$680K')
})
