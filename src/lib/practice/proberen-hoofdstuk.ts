/**
 * Hoofdstuk van een proefsom (`/proberen/<hoofdstuk>`), onthouden in de
 * tabblad-opslag zodat de eerste keer inloggen na registreren naar datzelfde
 * hoofdstuk gaat in plaats van naar de lege /dashboard (INT-1036). Zelfde
 * patroon als `bron.ts` voor `?van=`: sessionStorage, geen cookie, geen
 * server-call.
 */
import { THEORIE_SLUGS } from '@/lib/theorie-slugs'

type TheorieSlug = (typeof THEORIE_SLUGS)[number]

/** Sleutel in de opslag van dit tabblad. */
export const PROBEER_HOOFDSTUK_TABBLAD = 'integraal-probeer-hoofdstuk'

const TOEGESTAAN = new Set<string>(THEORIE_SLUGS)

/** Alleen een bestaande theorieslug. Leeg, onbekend of iets anders wordt null. */
export function leesProbeerHoofdstuk(waarde: unknown): TheorieSlug | null {
  if (typeof waarde !== 'string') return null
  const schoon = waarde.trim().toLowerCase()
  if (!TOEGESTAAN.has(schoon)) return null
  return schoon as TheorieSlug
}

/** Zet het hoofdstuk in de tabblad-opslag. Faalt stil zonder opslag. */
export function onthoudProbeerHoofdstuk(hoofdstuk: string): void {
  if (!leesProbeerHoofdstuk(hoofdstuk)) return
  try {
    sessionStorage.setItem(PROBEER_HOOFDSTUK_TABBLAD, hoofdstuk)
  } catch {
    // Geen opslag, bijvoorbeeld privénavigatie: dan maar geen snelkoppeling.
  }
}

/** Leest het hoofdstuk dat dit tabblad onthield. Faalt stil zonder opslag. */
export function probeerHoofdstukUitTabblad(): TheorieSlug | null {
  try {
    return leesProbeerHoofdstuk(sessionStorage.getItem(PROBEER_HOOFDSTUK_TABBLAD))
  } catch {
    return null
  }
}

/**
 * Wist het onthouden hoofdstuk: dit mag maar één keer meetellen, bij de
 * eerstvolgende keer inloggen. Latere logins (of een nieuwe tab) zien niets
 * meer en gaan gewoon naar /dashboard.
 */
export function wisProbeerHoofdstuk(): void {
  try {
    sessionStorage.removeItem(PROBEER_HOOFDSTUK_TABBLAD)
  } catch {
    // Geen opslag: er was dus ook niets te wissen.
  }
}

/** Waar de inlogactie naartoe stuurt: het onthouden hoofdstuk, of /dashboard. */
export function bestemmingNaInloggen(locale: string, hoofdstukVeld: unknown): string {
  const hoofdstuk = leesProbeerHoofdstuk(hoofdstukVeld)
  return hoofdstuk ? `/${locale}/theorie/${hoofdstuk}` : `/${locale}/dashboard`
}
