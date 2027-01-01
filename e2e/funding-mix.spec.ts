import { test, expect } from '@playwright/test'

test.describe('Funding Mix calculator: golden path', () => {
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

    // Results should now compute, so look for dilution output
    await expect(page.getByText(/dilution/i)).toBeVisible({ timeout: 3000 })
  })

  test('Share menu copies a short link', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.getByRole('button', { name: 'Share' }).click()
    await page.getByRole('menuitem', { name: /^Copy link/ }).click()
    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\?s=tf$/)
  })

  test('funding type dropdown works by keyboard and mouse', async ({ page }) => {
    await page.getByRole('button', { name: /Add funding source/i }).click()
    const type = page.getByRole('button', { name: /^Funding type/ })
    await type.click()
    await page.getByRole('menuitemradio', { name: 'Foundation award' }).click()
    await expect(type).toHaveText('Foundation award')
    await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('$100,000')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await type.press('Enter')
    await expect(page.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    await expect(type).toHaveText('Priced equity round')
  })

  test('typed and pasted amounts are grouped and read correctly', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const preMoney = page.getByLabel('Pre-money valuation')
    await preMoney.fill('')
    await preMoney.pressSequentially('1200000')
    await expect(preMoney).toHaveValue('$1,200,000')
    await preMoney.press('Backspace')
    await expect(preMoney).toHaveValue('$120,000')
    for (const [entry, shown] of [['1,200,000.50', '$1,200,001'], ['1.2M', '$1,200,000'], ['250K', '$250,000']]) {
      await page.evaluate(text => navigator.clipboard.writeText(text), entry)
      await preMoney.selectText()
      await preMoney.press('ControlOrMeta+v')
      await preMoney.blur()
      await expect(preMoney).toHaveValue(shown)
    }
  })

  test('loading the example over entries asks in a dialog', async ({ page }) => {
    await page.getByRole('button', { name: /Add funding source/i }).click()
    await page.getByRole('button', { name: /Load typical/ }).click()
    await expect(page.getByRole('dialog', { name: 'Replace your numbers?' })).toBeVisible()
    await page.getByRole('button', { name: 'Load example' }).click()
    await expect(page.getByLabel('Amount', { exact: true })).toHaveCount(4)
    await page.getByRole('button', { name: 'Remove funding source' }).first().click()
    await expect(page.getByLabel('Amount', { exact: true })).toHaveCount(3)
  })
})
