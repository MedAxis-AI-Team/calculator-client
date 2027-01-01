import { test, expect } from '@playwright/test'

// Scenario A encoded: preMoney=8M, founderOwnershipPct=100, equity=2M → dilution 20.0%
const SCENARIO_A_ENCODED = btoa(JSON.stringify({
  version: 1,
  activeTab: 'funding_mix',
  currency: 'USD',
  company: { preMoney: 8_000_000, founderOwnershipPct: 100 },
  fundingSources: [{ id: 'equity', type: 'equity', amount: 2_000_000 }],
  runway: { cashOnHand: 0, monthlyBurn: 0, monthlyInflows: 0, pendingAwardAmount: 0, pendingTiming: 'uncertain' },
}))

test.describe('URL round-trip — state hydration', () => {
  test('loads Scenario A from URL and shows 20.0% dilution result', async ({ page }) => {
    await page.goto(`/?model=${SCENARIO_A_ENCODED}`)
    // Founder ownership = 80.0% (100% × (1 - 20%))
    await expect(page.getByText('80.0%')).toBeVisible({ timeout: 5000 })
  })

  test('invalid model param falls back to default state', async ({ page }) => {
    await page.goto('/?model=!!!invalid!!!')
    // Should still load without crashing
    await expect(page.getByRole('tab', { name: /Funding Mix/i })).toBeVisible()
  })
})

const MILESTONE_ENCODED = btoa(JSON.stringify({
  version: 1,
  activeTab: 'runway',
  currency: 'USD',
  company: { preMoney: 8_000_000, founderOwnershipPct: 75 },
  fundingSources: [],
  runway: {
    cashOnHand: 400_000, monthlyBurn: 45_000, monthlyInflows: 0, pendingAwardAmount: 275_000,
    pendingTiming: 'uncertain', milestoneMonth: 12, exactReceiptMonth: 11,
  },
}))

test.describe('URL round-trip — runway milestone', () => {
  test('link with a milestone opens the section and shows the bridge result', async ({ page }) => {
    await page.goto(`/?model=${MILESTONE_ENCODED}`)
    await expect(page.locator('.milestone-section')).toHaveAttribute('data-state', 'open')
    await expect(page.getByText('$140K still needed')).toBeVisible({ timeout: 5000 })
    await expect(page.getByText(/With a \$95K bridge and the \$275K award in month 11: \$230K remaining/)).toBeVisible()
    await expect(page.getByLabel('Months to milestone')).toHaveValue('12')
    await expect(page.getByLabel('Expected cash receipt month')).toHaveValue('11')
  })

  test('legacy link without milestone fields loads with the section closed', async ({ page }) => {
    await page.goto(`/?model=${SCENARIO_A_ENCODED}`)
    await page.getByRole('tab', { name: /Runway/i }).click()
    await expect(page.locator('.milestone-section')).not.toHaveAttribute('data-state', 'open')
  })

  test('out-of-range month snaps to 60 on blur', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('tab', { name: /Runway/i }).click()
    await page.getByText(/Will your cash reach your next milestone/).click()
    const input = page.getByLabel('Months to milestone')
    await input.fill('75')
    await input.blur()
    await expect(input).toHaveValue('60')
  })
})

test.describe('short share links', () => {
  test('a short link restores both months and opens the section', async ({ page }) => {
    await page.goto('/?s=tr-ms12-rc11')
    await expect(page.locator('.milestone-section')).toHaveAttribute('data-state', 'open')
    await expect(page.getByLabel('Months to milestone')).toHaveValue('12')
    await expect(page.getByLabel('Expected cash receipt month')).toHaveValue('11')
  })
})
