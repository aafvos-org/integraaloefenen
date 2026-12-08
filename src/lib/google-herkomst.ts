/**
 * Komt deze bezoeker van een zoekresultaat van Google, Bing, Ecosia (INT-896)
 * of DuckDuckGo (INT-994)? Google geldt voor elk domein dat met `google.`
 * begint, gevolgd door een geldig TLD-stuk — `google.com`, `google.nl`,
 * `google.co.uk`, `google.com.au`, … — maar niet voor een ander domein dat
 * toevallig met "google" begint of eindigt (zoals `googleadservices.com`) of
 * een vals verlengd domein (`google.com.voorbeeld.nl`). Bing is dezelfde
 * regel met `bing.` in plaats van `google.`. Ecosia en DuckDuckGo gebruiken
 * allebei maar één vast domein, `ecosia.org` en `duckduckgo.com`, geen andere
 * TLD's. Deze regels staan ook, als losse strings, in `scriptDatBronOnthoudt`
 * in `bron.ts` en in `scriptDatVakantieBalkToont` in `vakantiebalk.ts` — die
 * scripts draaien in de browser en kunnen geen modules importeren.
 * `bron.test.ts` en `vakantiebalk.test.ts` vergelijken die strings met de
 * regels hieronder, zodat ze niet uit elkaar kunnen groeien.
 */
export const GOOGLE_ZOEKDOMEIN = /^google\.[a-z]{2,3}(\.[a-z]{2,3})?$/
export const BING_ZOEKDOMEIN = /^bing\.[a-z]{2,3}(\.[a-z]{2,3})?$/
export const ECOSIA_ZOEKDOMEIN = /^ecosia\.org$/
export const DUCKDUCKGO_ZOEKDOMEIN = /^duckduckgo\.com$/

export function isGoogleZoekdomein(verwijzerDomein: string | null): boolean {
  if (verwijzerDomein === null) return false
  return GOOGLE_ZOEKDOMEIN.test(verwijzerDomein)
}

/** Google, Bing, Ecosia of DuckDuckGo — de zoekmachines die de zoek-strip tonen. */
export function isZoekmachineZoekdomein(verwijzerDomein: string | null): boolean {
  if (verwijzerDomein === null) return false
  return (
    GOOGLE_ZOEKDOMEIN.test(verwijzerDomein) ||
    BING_ZOEKDOMEIN.test(verwijzerDomein) ||
    ECOSIA_ZOEKDOMEIN.test(verwijzerDomein) ||
    DUCKDUCKGO_ZOEKDOMEIN.test(verwijzerDomein)
  )
}
