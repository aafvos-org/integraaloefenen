/**
 * Aanmelden met Google (INT-249).
 *
 * De knop staat er pas als de vlag bij de build aan staat. Next.js bakt
 * `NEXT_PUBLIC_*` in tijdens de build, dus aanzetten in de omgeving van de
 * site werkt pas na een nieuwe build.
 */

const STANDAARD_VOLGENDE = '/nl/dashboard'

type Meta = Record<string, unknown> | null | undefined

export type GebruikerVoorGoogle = {
  app_metadata?: { provider?: string } | null
  identities?: { provider?: string }[] | null
  user_metadata?: Meta
  created_at?: string | null
  last_sign_in_at?: string | null
}

/** Alleen de letter `1` telt. Iets anders laat de knop weg. */
export function googleLoginAan(): boolean {
  return process.env.NEXT_PUBLIC_GOOGLE_LOGIN === '1'
}

export function komtVanGoogle(user: GebruikerVoorGoogle | null | undefined): boolean {
  if (!user) return false
  if (user.app_metadata?.provider === 'google') return true
  return (user.identities ?? []).some((id) => id.provider === 'google')
}

/**
 * Querynaam waarmee `/auth/callback` aan de browser doorgeeft dat dit een
 * gloednieuw Google-account is (INT-909). `src/lib/meten/verzamelaar.ts` leest
 * hem bij de eerste pagina na het inloggen en haalt hem meteen weer weg.
 */
export const NIEUWE_REGISTRATIE_PARAM = 'nieuweRegistratie'

/**
 * Hoeveel ruimte er zit tussen `created_at` en `last_sign_in_at` voordat we
 * een Google-aanmelding nog een nieuw account noemen. Ruim genoeg voor de tijd
 * die Supabase nodig heeft om de rij aan te maken en meteen in te loggen.
 */
const NIEUWE_REGISTRATIE_MS = 10_000

/**
 * Is dit de allereerste sessie van dit Google-account? Supabase zet bij
 * aanmaken `last_sign_in_at` gelijk aan `created_at`; bij elke latere inlog
 * schuift `last_sign_in_at` verder op, terwijl `created_at` blijft staan.
 * Bestaande gebruikers die opnieuw inloggen krijgen zo geen extra registratie
 * (INT-909).
 */
export function isNieuweGoogleRegistratie(
  user: GebruikerVoorGoogle | null | undefined,
): boolean {
  if (!komtVanGoogle(user)) return false
  const aangemaakt = user?.created_at ? new Date(user.created_at).getTime() : NaN
  const laatsteInlog = user?.last_sign_in_at ? new Date(user.last_sign_in_at).getTime() : NaN
  if (!Number.isFinite(aangemaakt) || !Number.isFinite(laatsteInlog)) return false
  return Math.abs(laatsteInlog - aangemaakt) < NIEUWE_REGISTRATIE_MS
}

/**
 * Eerste keer via Google, en er is nog geen gebruikersnaam.
 * Wie de vraag al beantwoord heeft (ook door het veld leeg te laten) krijgt
 * hem niet opnieuw. Een naam op het profiel of in de aanmeldgegevens telt ook.
 */
export function moetGebruikersnaamVragen(
  user: GebruikerVoorGoogle | null | undefined,
  profielNaam: string | null | undefined,
): boolean {
  if (!komtVanGoogle(user)) return false
  if (user?.user_metadata?.gebruikersnaam_gevraagd === true) return false
  const gekozen =
    typeof user?.user_metadata?.username === 'string' ? user.user_metadata.username.trim() : ''
  if (gekozen) return false
  if (typeof profielNaam === 'string' && profielNaam.trim()) return false
  return true
}

/**
 * Alleen een pad op deze site, met de taal vooraan. Iets anders (een andere
 * site, de naam-pagina zelf) wordt het dashboard, zodat een link niemand
 * weg kan sturen.
 */
export function veiligeVolgende(waarde: string | null | undefined): string {
  if (!waarde) return STANDAARD_VOLGENDE
  if (waarde !== '/nl' && !waarde.startsWith('/nl/')) return STANDAARD_VOLGENDE
  if (waarde.includes('\\') || waarde.includes('://') || waarde.includes('//')) {
    return STANDAARD_VOLGENDE
  }
  if (
    waarde === '/nl/gebruikersnaam' ||
    waarde.startsWith('/nl/gebruikersnaam/') ||
    waarde.startsWith('/nl/gebruikersnaam?')
  ) {
    return STANDAARD_VOLGENDE
  }
  if (waarde === '/nl') return STANDAARD_VOLGENDE
  return waarde
}
