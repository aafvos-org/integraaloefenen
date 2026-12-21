import { expect, test } from '@playwright/test'

/**
 * Op computer staat de hoofdstukkenzijbalk vast open naast de inhoud. Op
 * telefoon is er geen zijbalk: in plaats daarvan staat er een knop met het
 * huidige hoofdstuk die een scherm met de hoofdstukkenlijst opent (INT-581,
 * INT-659).
 */
test('de hoofdstukkenzijbalk staat open op computer @telefoon', async ({ page }) => {
  const breed = (page.viewportSize()?.width ?? 1280) >= 1024

  await page.goto('/nl/theorie/k3')

  // De titel en de knop om te oefenen moeten meteen in beeld staan.
  // "Probeer 3 sommen" staat meerdere keren op de pagina (op telefoon ook
  // als herhaalde knop bovenaan, zie de test hieronder, en onderaan bij de
  // voorbeeldopgaven), dus de eerste.
  await expect(page.getByRole('heading', { name: 'K.3 – Cyclometrische functies' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Probeer 3 sommen' }).first()).toBeVisible()

  if (breed) {
    const toggle = page.getByRole('button', { name: /zijbalk/i })
    const anderHoofdstuk = page.getByRole('link', { name: /substitutiemethode/i })
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(anderHoofdstuk).toBeVisible()
  } else {
    await expect(page.getByRole('button', { name: /zijbalk/i })).toBeHidden()
  }
})

/**
 * INT-867: op telefoon stuurden de bezoeken naar een theoriehoofdstuk niet
 * door naar /proberen — de knop stond pas na de titel en een eventuele
 * intro, en kon zo buiten het eerste scherm vallen. Er staat nu een
 * herhaalde knop meteen bovenaan (vóór de titel), zodat hij altijd zonder
 * scrollen bereikbaar is, ongeacht hoe lang de hoofdstuktitel of -intro is.
 */
test('de herhaalde "Probeer 3 sommen"-knop staat op telefoon al in het eerste scherm @telefoon', async ({
  page,
}) => {
  test.skip((page.viewportSize()?.width ?? 1280) >= 1024, 'de herhaalde knop is lg:hidden')

  await page.goto('/nl/theorie/k3')

  const herhaaldeKnop = page.getByRole('link', { name: 'Probeer 3 sommen' }).first()
  await expect(herhaaldeKnop).toBeInViewport()
  await expect(herhaaldeKnop).toHaveAttribute('href', '/nl/proberen/k3?van=theorie')

  await herhaaldeKnop.click()
  await expect(page).toHaveURL(/\/proberen\/k3(\?|$)/)
})

/**
 * INT-659: de mobiele hoofdstukknop stond in normale documentflow in de
 * (korte) zijbalk en scrolde daardoor mee uit beeld — na een stuk scrollen
 * moest je eerst terug naar boven om van hoofdstuk te wisselen. De knop staat
 * nu `sticky` als eerste kind van de lange scrollende inhoud, dus blijft hij
 * bereikbaar ongeacht de scrolpositie.
 */
test('de hoofdstukknop op telefoon blijft bereikbaar na scrollen en wisselt van hoofdstuk @telefoon', async ({
  page,
}) => {
  // Alleen op telefoonformaat: vanaf het lg-breakpoint is deze knop `lg:hidden`
  // en staat de zijbalk vast naast de inhoud (zie de andere test hierboven).
  test.skip((page.viewportSize()?.width ?? 1280) >= 1024, 'alleen relevant op telefoonformaat')

  await page.goto('/nl/theorie/k3')

  const hoofdstukKnop = page.getByRole('button', { name: 'K.3 – Cyclometrische functies' })
  await expect(hoofdstukKnop).toBeInViewport()

  // window.scrollTo in plaats van een nagebootste muiswielbeweging: op de
  // CI-runner vertaalt page.mouse.wheel() op een mobiele (touch-emulatie)
  // viewport niet altijd betrouwbaar naar een echte scroll (INT-1060). Deze
  // test gaat over het resultaat (blijft de knop bereikbaar), niet over hoe
  // de leerling scrolt, dus een directe scroll test hetzelfde gedrag.
  await page.evaluate(() => window.scrollTo(0, 700))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
  await expect(hoofdstukKnop).toBeInViewport()

  await hoofdstukKnop.click()
  const dialoog = page.getByRole('dialog', { name: 'Kies een hoofdstuk' })
  await expect(dialoog).toBeVisible()

  await dialoog.getByRole('link', { name: /substitutiemethode/i }).click()
  await expect(dialoog).toBeHidden()
  await expect(page).not.toHaveURL(/k3$/)
})

/**
 * INT-657: een hoofdstukpagina is een eigen route (geen gedeelde layout), dus
 * wordt hij bij elke navigatie volledig ver- en hermonteerd. Zonder eigen
 * ingreep (zie `useScrollrestauratie` in theorie-layout.tsx) scrolt de
 * terugknop dan altijd naar boven in plaats van terug naar de leespositie.
 */
test('scrollpositie op een hoofdstukpagina blijft bewaard na terugknop @telefoon', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 1280) >= 1024, 'alleen relevant op telefoonformaat')

  await page.goto('/nl/theorie/k3')

  // Wacht op de echte inhoud (niet theorie/loading.tsx, de PageSpinner):
  // zonder deze wacht scrollt een test soms tegen een nog korte spinner aan
  // (document korter dan 700px) en blijft window.scrollY op 0 staan, ook na
  // een latere scrollpoging — de eendmalige scroll hieronder loopt dan de
  // race met het inladen van de pagina mis (INT-1060).
  await expect(page.getByRole('heading', { name: /cyclometrische functies/i })).toBeVisible()

  // window.scrollTo in plaats van een nagebootste muiswielbeweging: op de
  // CI-runner vertaalt page.mouse.wheel() op een mobiele (touch-emulatie)
  // viewport niet altijd betrouwbaar naar een echte scroll (INT-1060). Deze
  // test gaat over het bewaren van de scrollpositie, niet over hoe de
  // leerling scrolt, dus een directe scroll triggert hetzelfde
  // scroll-event en dezelfde opslag.
  await page.evaluate(() => window.scrollTo(0, 700))
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
  // De scrollpositie wordt gedebouncet opgeslagen (150ms); wacht dat af voor
  // we wegnavigeren.
  await page.waitForTimeout(300)
  const positieVoorWeg = await page.evaluate(() => window.scrollY)

  await page.getByRole('button', { name: /cyclometrische functies/i }).click()
  await page.getByRole('dialog', { name: 'Kies een hoofdstuk' }).getByRole('link', { name: /substitutiemethode/i }).click()
  await expect(page).toHaveURL(/substitutiemethode$/)

  await page.goBack()
  await expect(page).toHaveURL(/k3$/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(positieVoorWeg - 50)
})
