import { expect, test } from '@playwright/test'

/**
 * Proberen zonder account: drie sommen van een theoriehoofdstuk, nakijken
 * en stappenplan, en daarna de knop naar registreren. /oefenen blijft dicht
 * voor wie niet is ingelogd, maar stuurt sinds INT-866 naar een proefpagina
 * in plaats van naar /inloggen.
 */

test('de startpagina begint meteen met een proefsom, zonder account @telefoon', async ({
  page,
}) => {
  // INT-830: de proefsom (niveaukeuze, invoer, Nakijken) staat meteen op de
  // startpagina zelf, niet achter een losse "Probeer"-knop naar een andere
  // pagina. Registreren/Inloggen staan niet meer als knoppen in de kop.
  await page.goto('/nl')
  const kop = page.locator('section').first()
  await expect(kop.getByRole('link', { name: 'Gratis account aanmaken' })).toHaveCount(0)
  await expect(kop.getByRole('link', { name: 'Inloggen', exact: true })).toHaveCount(0)

  // INT-865: de niveaukeuze staat er nog niet, de bezoeker start meteen bij
  // de makkelijke som.
  await expect(page.getByRole('button', { name: 'Makkelijk' })).toHaveCount(0)

  await page.getByPlaceholder('Bijv. x^3/3 + sin(x)').fill('3*x^2 + 5*x')
  await page.getByRole('button', { name: 'Nakijken' }).click()
  await expect(page.getByText('Goed gedaan!')).toBeVisible()

  // Registreren staat er na het nakijken wel, als tekstlink bij het resultaat.
  await expect(page.getByRole('link', { name: 'Verder oefenen, gratis →' })).toHaveAttribute(
    'href',
    /\/registreren/,
  )
})

test('de niveaukeuze verschijnt pas na de eerste poging (INT-865) @telefoon', async ({
  page,
}) => {
  await page.goto('/nl')
  await expect(page.getByText('Ander niveau proberen?')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Makkelijk' })).toHaveCount(0)

  // Ook een fout antwoord telt als een eerste poging.
  await page.getByPlaceholder('Bijv. x^3/3 + sin(x)').fill('x')
  await page.getByRole('button', { name: 'Nakijken' }).click()
  await expect(page.getByText('Niet helemaal goed')).toBeVisible()

  await expect(page.getByText('Ander niveau proberen?')).toBeVisible()
  const gemiddeld = page.getByRole('button', { name: 'Gemiddeld' })
  await expect(gemiddeld).toBeVisible()
  const box = await gemiddeld.boundingBox()
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)

  await gemiddeld.click()
  const invoer = page.getByPlaceholder('Bijv. x^3/3 + sin(x)')
  await expect(invoer).toBeVisible()
  await expect(invoer).toHaveValue('')
})

test('drie proefopgaven zonder account, daarna aanmelden @telefoon', async ({ page }) => {
  await page.goto('/nl/theorie/primitieve')
  // INT-867: op telefoon staat de knop twee keer (herhaald bovenaan en bij de
  // titel), dus de eerste.
  await page.getByRole('link', { name: 'Probeer 3 sommen' }).first().click()

  await expect(page).toHaveURL(/\/proberen\/primitieve/)
  await expect(page.getByRole('heading', { name: 'Som 1 van 3' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nakijken' })).toBeDisabled()

  await page.getByLabel('Jouw antwoord').fill('x^4/4 + sin(x)')
  await page.getByRole('button', { name: 'Nakijken' }).click()
  await expect(page.getByText('Goed!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Volgende' }).click()

  await expect(page.getByRole('heading', { name: 'Som 2 van 3' })).toBeVisible()
  await page.getByLabel('Jouw antwoord').fill('2*x^3 + cos(x)')
  await page.getByRole('button', { name: 'Nakijken' }).click()
  await expect(page.getByText('Goed!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Volgende' }).click()

  await expect(page.getByRole('heading', { name: 'Som 3 van 3' })).toBeVisible()
  await page.getByLabel('Jouw antwoord').fill('5*2^x/ln(2)')
  await page.getByRole('button', { name: 'Nakijken' }).click()
  await expect(page.getByText('Goed!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Klaar' }).click()

  await expect(
    page.getByRole('heading', {
      name: 'Goed bezig! Maak een gratis account om je voortgang te bewaren en verder te oefenen',
    }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Maak een gratis account' })).toHaveAttribute(
    'href',
    /\/registreren\?van=proberen$/,
  )
  await expect(
    page.getByText('Je klasgenoot kan dezelfde drie sommen maken zonder account.'),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stuur naar een klasgenoot' })).toBeVisible()

  const cookies = await page.context().cookies()
  expect(cookies.some((cookie) => /proberen|volg/i.test(cookie.name))).toBe(false)
})

test('op telefoon staat het antwoordveld in het eerste scherm, zonder scrollen (INT-895) @telefoon', async ({
  page,
}) => {
  await page.goto('/nl/proberen/k3')
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('Geen viewport ingesteld')

  const nakijken = page.getByRole('button', { name: 'Nakijken' })
  await expect(nakijken).toBeVisible()
  const box = await nakijken.boundingBox()
  if (!box) throw new Error('Nakijken-knop niet gevonden')
  expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('een fout antwoord toont het stappenplan @telefoon', async ({ page }) => {
  await page.goto('/nl/proberen/primitieve')
  await page.getByLabel('Jouw antwoord').fill('x')
  await page.getByRole('button', { name: 'Nakijken' }).click()
  await page.getByRole('button', { name: 'Laat het goede antwoord zien' }).click()
  await expect(page.getByText('Stappenplan: zo hoort het stap voor stap')).toBeVisible()
})

test('oefenen zonder account gaat naar een proefpagina, niet naar inloggen (INT-866)', async ({
  page,
}) => {
  await page.goto('/nl/oefenen')
  await expect(page).toHaveURL(/\/nl\/proberen\/primitieve$/)
})

test('oefenen met blok/cluster en van=voorbeeld gaat naar de bijbehorende proefpagina', async ({
  page,
}) => {
  // Dezelfde combinatie als de knop "Oefen dit soort sommen" op een
  // voorbeeldpagina (zie oefenPad in content/voorbeelden.ts).
  await page.goto('/nl/oefenen?blok=k2a&cluster=k2a_ln&van=voorbeeld')
  await expect(page).toHaveURL(/\/nl\/proberen\/partieel-integreren\?van=voorbeeld$/)
})

test('een antwoordpagina heeft bovenaan een eigen proefknop', async ({ page }) => {
  await page.goto('/nl/voorbeeld/1-over-x')
  // Staat ook nog eens onder het antwoord (INT-934): bovenste knop pakken.
  await page.getByRole('link', { name: 'Oefen dit zelf — 3 sommen, geen account' }).first().click()
  await expect(page).toHaveURL(/\/proberen\/primitieve/)
  await expect(page.getByRole('heading', { name: 'Som 1 van 3' })).toBeVisible()
})

test('een antwoordpagina heeft ook onder het antwoord een proefknop (INT-934)', async ({
  page,
}) => {
  await page.goto('/nl/voorbeeld/1-over-x')
  const knoppen = page.getByRole('link', { name: 'Oefen dit zelf — 3 sommen, geen account' })
  await expect(knoppen).toHaveCount(2)
  await knoppen.last().click()
  await expect(page).toHaveURL(/\/proberen\/primitieve/)
  await expect(page.getByRole('heading', { name: 'Som 1 van 3' })).toBeVisible()
})

test('de voorbeeldopgaven hebben dezelfde proefknop', async ({ page }) => {
  await page.goto('/nl/theorie/k3')
  const knoppen = page.getByRole('link', { name: 'Probeer 3 sommen' })
  await expect(knoppen.first()).toBeVisible()
  await knoppen.last().click()
  await expect(page).toHaveURL(/\/proberen\/k3/)
  await expect(page.getByRole('heading', { name: 'Som 1 van 3' })).toBeVisible()
})
