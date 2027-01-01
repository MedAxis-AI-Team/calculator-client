import { test, expect } from '@playwright/test'

test.describe('Funding Mix calculator — golden path', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('page loads with Funding Mix tab active', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /Funding Mix/i })).toBeVisible()
  })

  test('shows pre-money prompt before any input', async ({ page }) => {
    await expect(page.getByText(/Enter a pre-money valuation/)).toBeVisible()
  })

  test('shows ownership result after entering equity and pre-money', async ({ page }) => {
    // The default state has preMoney=8M and founderOwnershipPct=75 pre-loaded
    // Add an equity source via the Add button
    await page.getByRole('button', { name: /Add funding source/i }).click()

    // Results should now compute — look for dilution output
    await expect(page.getByText(/dilution/i)).toBeVisible({ timeout: 3000 })
  })

  test('Share menu copies a link with the model param', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.getByRole('button', { name: 'Share' }).click()
    await page.getByRole('button', { name: /^Copy link/ }).click()
    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('model=')
  })

  test('funding type dropdown works by keyboard and mouse', async ({ page }) => {
    await page.getByRole('button', { name: /Add funding source/i }).click()
    const type = page.getByRole('combobox', { name: 'Funding type' })
    await type.click()
    await page.getByRole('option', { name: 'Foundation award' }).click()
    await expect(type).toHaveText('Foundation award')
    await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('$100,000')
    await type.press('ArrowDown')
    await type.press('Home')
    await type.press('Enter')
    await expect(type).toHaveText('Priced equity round')
  })

  test('typed and pasted amounts are read correctly on the funding tab', async ({ page }) => {
    const preMoney = page.getByLabel('Pre-money valuation')
    for (const [entry, shown] of [['1,200,000.50', '$1,200,001'], ['1.2M', '$1,200,000'], ['250K', '$250,000']]) {
      await preMoney.fill(entry)
      await preMoney.blur()
      await expect(preMoney).toHaveValue(shown)
    }
    await preMoney.click()
    await preMoney.press('ControlOrMeta+a')
    await preMoney.pressSequentially('$400,000')
    await preMoney.blur()
    await expect(preMoney).toHaveValue('$400,000')
  })
})
