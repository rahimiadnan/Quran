import { expect, test } from '@playwright/test'

test('learning path, then a claim: change the recipe and reproduce it from the permalink', async ({ page }) => {
  await page.goto('/#/learn/1')

  // Step 1: tap all 19 letters of the Basmala.
  const letters = page.getByTestId('letter')
  await expect(letters).toHaveCount(19)
  for (let i = 0; i < 19; i++) await letters.nth(i).click()
  await page.getByTestId('learn-next').click()

  // Step 2: produce three different counts to unlock the next step.
  // The yawm claim recipe excludes both pronoun suffixes and يومئذ compounds (365).
  const count = page.getByTestId('learn-count')
  await expect(count).toHaveAttribute('data-value', '365')
  // + يومئذ compounds (70), pronoun suffixes still excluded
  await page.locator('label', { hasText: 'يومئذ' }).click()
  await expect(count).toHaveAttribute('data-value', '435')
  // + pronoun suffixes (10): every singular form
  await page.locator('label', { hasText: 'يومهم' }).click()
  await expect(count).toHaveAttribute('data-value', '445')
  await page.getByTestId('learn-next').click()

  // Step 3: finish and earn the badge.
  await page.getByTestId('learn-finish').click()
  await expect(page.getByTestId('badge')).toBeVisible()

  // Open the yawm claim from the wall.
  await page.goto('/#/claims')
  await page.getByTestId('claim-card-art-yawm-365').click()
  const live = page.getByTestId('live-count')
  await expect(live).toHaveAttribute('data-value', '365')
  await expect(page.getByTestId('verdict')).toHaveAttribute('data-verdict', 'recipe_dependent')

  // Change the recipe: include يومئذ compounds (pronoun suffixes stay excluded) → 365 + 70.
  await page.locator('label', { hasText: 'يومئذ' }).click()
  await expect(live).toHaveAttribute('data-value', '435')

  // The permalink reproduces the same count in a fresh page.
  const url = await page.getByTestId('permalink').inputValue()
  expect(url).toContain('?r=')
  const fresh = await page.context().newPage()
  await fresh.goto(url)
  await expect(fresh.getByTestId('live-count')).toHaveAttribute('data-value', '435')
})

test('evidence rows open the verbatim verse with a translation', async ({ page }) => {
  await page.goto('/#/claim/art-shahr-12')
  const rows = page.getByTestId('evidence').getByRole('button')
  await rows.first().click()
  await expect(page.getByText(/Terjemahan/)).toBeVisible()
})

test('tawafuq map: atlas opens a page, statistics show the multiple-comparison summary, any spread', async ({ page }) => {
  await page.goto('/#/tawafuq')
  const cells = page.getByTestId('atlas').getByRole('button')
  await expect(cells).toHaveCount(604)
  await page.locator('[data-page="353"]').click()
  await expect(page.getByTestId('map-spread')).toContainText('353–354')

  await page.goto('/#/tawafuq?v=stats')
  await expect(page.getByTestId('tawafuq-stats').locator('tbody tr')).toHaveCount(4)
  await expect(page.getByTestId('tawafuq-summary')).toContainText('168')

  await page.goto('/#/tawafuq?v=spread&p=354')
  await expect(page.getByTestId('map-spread')).toContainText('353–354')
  await expect(page.getByText(/Layout B \(Madani/)).toBeVisible()
  await page.getByTestId('map-page').fill('1')
  await expect(page.getByTestId('map-spread')).toContainText('1–2')
})

test('tawafuq 3D stack lists occurrences and reports where the needle passes', async ({ page }) => {
  // Page 1 (Al-Fatiha) contains "Allah"; page 2 (Al-Baqarah 2:1–5) does not.
  await page.goto('/#/tawafuq?v=stack&p=1')
  await expect(page.getByTestId('stack-summary')).toBeVisible()
  await expect(page.getByTestId('stack-page')).toHaveValue('1')
  await page.getByTestId('stack-page').fill('2')
  await expect(page.getByTestId('stack-summary')).toHaveCount(0)
})

for (const path of ['', 'claims', 'claim/art-pair-man-woman', 'lab', 'kursi', 'timeline', 'tawafuq', 'tawafuq?v=stats', 'tawafuq?v=stack', 'learn/2']) {
  test(`no horizontal page scroll at 360px: /${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(`/#/${path}`)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}
