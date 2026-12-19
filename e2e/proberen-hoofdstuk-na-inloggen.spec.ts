import { expect, test, type Page } from '@playwright/test'

import { TESTLEERLING, foutmelding } from './leerling'

/**
 * Wie `/proberen/<hoofdstuk>` deed zonder account en daarna voor het eerst
 * inlogt, komt in dat hoofdstuk terecht in plaats van op de lege /dashboard
 * (INT-1036). Dat moet ook overleven als de eerste inlogpoging mislukt (bijv.
 * een typefout in het wachtwoord): het verborgen veld met het onthouden
 * hoofdstuk mocht eerder al leeglopen bij de her-render met de foutmelding,
 * waardoor een gelukte tweede poging alsnog naar /dashboard ging — precies
 * het probleem dat deze taak moest oplossen, maar dan verborgen achter één
 * mislukte poging.
 */

/**
 * Wacht tot het verborgen veld de onthouden waarde heeft. Zonder dit kan de
 * test zelf sneller zijn dan de hydratie van de pagina: het veld begint
 * server-gerenderd leeg en React vult het pas bij na het laden (zie
 * `login-form.tsx`). Hetzelfde patroon als `kiesOpgave` en `menuMetUitloggen`
 * in `leerling.ts` voor "de eerste klik kan te vroeg komen".
 */
async function wachtTotHoofdstukGelezenIs(page: Page, hoofdstuk: string) {
  await expect(page.locator('input[name="hoofdstuk"]')).toHaveValue(hoofdstuk)
}

test('een gelukte inlogpoging na /proberen/<hoofdstuk> gaat naar dat hoofdstuk, niet naar het lege dashboard', async ({
  page,
}) => {
  await page.goto('/nl/proberen/primitieve')

  await page.goto('/nl/inloggen')
  await wachtTotHoofdstukGelezenIs(page, 'primitieve')

  await page.locator('input[name="email"]').fill(TESTLEERLING.email)
  await page.locator('input[name="password"]').fill(TESTLEERLING.wachtwoord)
  await page.getByRole('button', { name: 'Inloggen' }).click()

  await expect(page).toHaveURL(/\/nl\/theorie\/primitieve/)
})

test('mislukte eerste inlogpoging verliest het onthouden hoofdstuk niet; de tweede, gelukte poging gaat er alsnog naartoe', async ({
  page,
}) => {
  await page.goto('/nl/proberen/primitieve')

  await page.goto('/nl/inloggen')
  await wachtTotHoofdstukGelezenIs(page, 'primitieve')

  await page.locator('input[name="email"]').fill(TESTLEERLING.email)
  await page.locator('input[name="password"]').fill('duidelijk-fout-wachtwoord')
  await page.getByRole('button', { name: 'Inloggen' }).click()

  await expect(foutmelding(page)).toHaveText(
    'Onjuiste combinatie van e-mailadres en wachtwoord.',
  )
  await expect(page).toHaveURL(/\/nl\/inloggen/)
  // Het verborgen veld hoort, ook na de mislukte poging, nog steeds de
  // onthouden waarde te hebben — dat is precies wat deze test controleert.
  await wachtTotHoofdstukGelezenIs(page, 'primitieve')

  await page.locator('input[name="email"]').fill(TESTLEERLING.email)
  await page.locator('input[name="password"]').fill(TESTLEERLING.wachtwoord)
  await page.getByRole('button', { name: 'Inloggen' }).click()

  await expect(page).toHaveURL(/\/nl\/theorie\/primitieve/)
})
