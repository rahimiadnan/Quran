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

test('ask: search a Malay word, count its root family, reproduce it from the permalink', async ({ page }) => {
  await page.goto('/#/ask')
  await page.getByTestId('ask-search').fill('sabar')
  // Exact keyword first: صَبْر (patience), 15 words.
  await page.getByTestId('ask-hit').first().click()
  const count = page.getByTestId('ask-count')
  await expect(count).toHaveAttribute('data-value', '15')

  // Whole root family صبر: 103 words; without attached pronouns: 68.
  await page.getByRole('button', { name: 'Seluruh keluarga akar' }).click()
  await expect(count).toHaveAttribute('data-value', '103')
  await page.locator('label', { hasText: 'يومهم' }).click()
  await expect(count).toHaveAttribute('data-value', '68')

  const url = await page.getByTestId('permalink').inputValue()
  expect(url).toContain('u=root')
  const fresh = await page.context().newPage()
  await fresh.goto(url)
  await expect(fresh.getByTestId('ask-count')).toHaveAttribute('data-value', '68')
})

test('ask: Arabic input matches by letters, and invalid permalink values are ignored', async ({ page }) => {
  await page.goto('/#/ask')
  await page.getByTestId('ask-search').fill('صبر')
  await expect(page.getByTestId('ask-hit').first()).toBeVisible()
  await page.goto('/#/ask?l=xyz&u=root')
  await expect(page.getByTestId('ask-count')).toHaveCount(0)
})

test('discover: every module shows its result next to a baseline', async ({ page }) => {
  await page.goto('/#/discover')
  await expect(page.getByTestId('pairs-equal-default')).toHaveText('1 / 24')

  await page.getByTestId('discover-tab-rhyme').click()
  await expect(page.getByTestId('rhyme-strip').getByRole('button')).toHaveCount(114)
  await expect(page.getByTestId('rhyme-same')).toContainText('%')

  await page.getByTestId('discover-tab-ring').click()
  await page.getByTestId('ring-surah').selectOption('11')
  await expect(page).toHaveURL(/m=ring&s=11/)
  await expect(page.getByTestId('ring-observed')).toBeVisible()

  await page.getByTestId('discover-tab-adjacent').click()
  await expect(page.getByTestId('adjacent-distance').locator('li')).toHaveCount(8)

  await page.getByTestId('discover-tab-letters').click()
  await expect(page.getByTestId('letters-table').locator('tbody tr')).toHaveCount(29)
})

test('scan: Sirius distance under every recipe, then hunt the number and check a ratio', async ({ page }) => {
  await page.goto('/#/scan')
  await expect(page.getByTestId('scan-letters')).toHaveText('860')
  await page.getByTestId('scan-target').fill('861')
  await expect(page.getByTestId('scan-matches')).toHaveText(/^0 /)

  await page.getByTestId('scan-b-verse').fill('53:49')
  await page.getByRole('button', { name: /^53:49:4 / }).click()
  await expect(page).toHaveURL(/b=53%3A49%3A4/)
  await expect(page.getByTestId('scan-words')).not.toHaveText('223')

  await page.goto('/#/scan?m=hunt&n=861&s=53')
  await expect(page.getByTestId('hunt-count')).toHaveText('27')
  await page.getByTestId('hunt-n').fill('860')
  await expect(page.getByTestId('hunt-count')).toHaveText('40')

  await page.getByTestId('scan-tab-ratio').click()
  await expect(page.getByTestId('ratio-count')).toHaveText(/^\d\d$/)
})

test('signs: filter by field, open a sign with its live verse, root count and related claim', async ({ page }) => {
  await page.goto('/#/signs')
  const cards = page.locator('[data-testid^="sign-card-"]')
  await expect(cards).toHaveCount(45)
  await page.getByRole('button', { name: 'Astronomi (11)' }).click()
  await expect(cards).toHaveCount(11)
  await page.getByTestId('sign-card-tariq').click()
  await expect(page).toHaveURL(/#\/signs\/tariq/)
  await expect(page.getByTestId('sign-root')).toHaveText('ط ر ق')
  await expect(page.getByTestId('sign-label').first()).toHaveAttribute('data-label', 'interpretive')
  await page.getByRole('link', { name: /Dinding Dakwaan/ }).click()
  await expect(page.getByTestId('verdict').first()).toHaveAttribute('data-verdict', 'reproduced')
})

test('observatory: overview numbers, dictionary heatmap, star map with baseline, root forest', async ({ page }) => {
  await page.goto('/#/cerap')
  await expect(page.getByTestId('ov-words')).toHaveText('77,429')
  await expect(page.getByTestId('skyline').locator('div')).toHaveCount(114)

  await page.getByTestId('cerap-tab-dictionary').click()
  await expect(page.getByTestId('heatmap').locator('div')).toHaveCount(114)
  await page.getByTestId('dict-search').fill('sabar')
  await expect(page.getByTestId('dict-list').locator('li').first()).toBeVisible()

  await page.getByTestId('cerap-tab-stars').click()
  await expect(page.getByTestId('star-summary')).toContainText('2:136')
  await page.getByRole('button', { name: 'Jambatan' }).click()
  await expect(page).toHaveURL(/t=bridges/)
  await expect(page.getByTestId('star-summary')).toContainText('720')

  await page.getByTestId('cerap-tab-roots').click()
  await expect(page.getByTestId('root-count')).toHaveText('854')
  await page.getByTestId('root-input').fill('ص ب ر')
  await page.getByTestId('root-input').press('Enter')
  await expect(page.getByTestId('root-count')).toHaveText('103')
})

test('hafazan: today shows the first lesson, practice counts reps to the end, finishing the day advances progress', async ({ page }) => {
  await page.goto('/#/hafazan')
  await expect(page.getByTestId('hafazan-done')).toContainText(/^0 \//)
  await page.getByTestId('hafazan-start').click()
  await expect(page).toHaveURL(/v=practice&r=114%3A1-6/)
  await page.getByTestId('practice-range').fill('114:1')
  await page.getByTestId('practice-range').press('Enter')
  await expect(page).toHaveURL(/r=114%3A1$/)
  for (let i = 0; i < 15; i++) await page.getByTestId('practice-tap').click()
  await expect(page.getByTestId('practice-done')).toBeVisible()
  await page.getByTestId('hafazan-tab-today').click()
  await page.getByTestId('hafazan-finish').click()
  await expect(page.getByTestId('hafazan-done')).toContainText(/^1 \//)
  await expect(page.getByTestId('hafazan-finish')).toBeDisabled()
})

test('kosa: flashcards start with the most frequent word, flip to the meaning, and the list searches glosses', async ({ page }) => {
  await page.goto('/#/kosa')
  await expect(page.getByTestId('flashcard-word')).toHaveText('مِن')
  await page.getByTestId('flashcard-flip').click()
  await expect(page.getByTestId('flashcard-gloss')).toHaveText('daripada')
  await page.getByTestId('flashcard-know').click()
  await expect(page.getByTestId('flashcard-word')).not.toHaveText('مِن')
  await page.getByTestId('kosa-tab-list').click()
  await expect(page.getByTestId('kosa-list').locator('li')).toHaveCount(100)
  await page.getByTestId('kosa-search').fill('bersabar')
  await expect(page.getByTestId('kosa-list').locator('li').first()).toBeVisible()
})

test('rasa: pick a mood for a verse of the day, ask for another, and browse duas', async ({ page }) => {
  await page.goto('/#/rasa')
  await page.getByTestId('mood-sad').click()
  await expect(page).toHaveURL(/m=sad/)
  const today = page.getByTestId('rasa-today')
  const first = await today.getAttribute('data-ref')
  await page.getByTestId('rasa-another').click()
  await expect(today).not.toHaveAttribute('data-ref', first ?? '')
  await page.getByTestId('mood-doa').click()
  await expect(page.getByTestId('dua-list').locator(':scope > li')).toHaveCount(29)
  await page.getByTestId('dua-search').fill('ibu bapa')
  await expect(page.getByTestId('dua-list').locator(':scope > li')).toHaveCount(3)
})

for (const path of ['', 'hafazan', 'hafazan?v=practice', 'hafazan?v=plan', 'hafazan?v=guide', 'kosa', 'kosa?v=list', 'rasa?m=sad', 'rasa?m=doa', 'claims', 'claim/art-pair-man-woman', 'claim/web-sirius-861', 'cerap', 'cerap?v=dictionary', 'cerap?v=stars', 'cerap?v=stars&t=bridges', 'cerap?v=roots', 'ask', `ask?l=${encodeURIComponent('صَبْر')}&u=root`, 'discover', 'discover?m=rhyme', 'discover?m=ring', 'discover?m=letters', 'scan', 'scan?m=hunt', 'scan?m=ratio', 'signs', 'signs/tariq', 'lab', 'kursi', 'timeline', 'tawafuq', 'tawafuq?v=stats', 'tawafuq?v=stack', 'learn/2']) {
  test(`no horizontal page scroll at 360px: /${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(`/#/${path}`)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
}

test('downloads progress and restores it after the browser is cleared', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('kosa.newPerDay', '25')
    localStorage.setItem('lang', 'en')
  })
  await page.reload()

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download' }).click()])
  expect(download.suggestedFilename()).toMatch(/^quran-explorer-progress-\d{4}-\d{2}-\d{2}\.json$/)
  const file = await download.path()

  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('button', { name: 'Muat turun' })).toBeVisible()

  page.once('dialog', (d) => void d.accept())
  await page.getByTestId('backup-file').setInputFiles(file)
  await expect(page.getByRole('button', { name: 'Download' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('kosa.newPerDay'))).toBe('25')

  await page.getByTestId('backup-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') })
  await expect(page.getByRole('alert')).toHaveText('This file is not a valid progress backup.')
})
