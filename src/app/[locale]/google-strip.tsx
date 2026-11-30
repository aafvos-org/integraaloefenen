'use client'

import { useSyncExternalStore } from 'react'
import { useTranslations } from 'next-intl'

import { bronUitTabblad } from '@/lib/bron'

import { HomepageStripRegel } from './homepage-strip-regel'

/**
 * Geen abonnement nodig: de tabblad-opslag verandert niet terwijl de pagina
 * open staat. `bronUitTabblad` dekt zowel een directe `?van=google`-landing
 * als een zoekresultaat van Google, Bing of Ecosia zonder koppelteken
 * (INT-896) — `scriptDatBronOnthoudt` in `bron.ts` zet in al die gevallen
 * dezelfde sessionStorage-waarde `google`, al vóór deze component rendert.
 */
function useKomtVanZoekmachine(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => bronUitTabblad() === 'google',
    () => false,
  )
}

/**
 * Eén korte regel boven de proefsom voor bezoekers die via een
 * zoekresultaat van Google, Bing of Ecosia binnenkomen, met of zonder
 * `?van=google` (zie `src/lib/bron.ts`, INT-896). Puur client-side, zodat de
 * openbare pagina's statisch blijven en er geen cookie of meting bij komt
 * (INT-583). Geen eigen knop (INT-830): de proefsom staat er vlak onder. De
 * tekst noemt bewust geen zoekmachine met naam, zodat hij voor alle drie
 * klopt.
 */
export function GoogleStrip() {
  const t = useTranslations('GoogleStrip')
  const zichtbaar = useKomtVanZoekmachine()

  if (!zichtbaar) return null

  return <HomepageStripRegel titel={t('title')} />
}
