/**
 * Gedeelde vorm achter een tip die maar één keer getoond mag worden op dit
 * apparaat: een vlag in localStorage, geen cookie, geparametriseerd op de
 * sleutel (INT-1059, eerder los gekopieerd in `deel-tip.ts` en
 * `meester-tip.ts`).
 */

export function opslag(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    // Privévenster met alles dicht: dan is er geen opslag.
    return null
  }
}

/** Of de tip onder deze sleutel nog niet eerder getoond is op dit apparaat. */
export function magEenmaligeTipTonen(
  sleutel: string,
  storage: Pick<Storage, 'getItem'> | null = opslag(),
): boolean {
  try {
    return storage?.getItem(sleutel) !== '1'
  } catch {
    return false
  }
}

/** Onthoudt dat de tip onder deze sleutel getoond is, zodat hij niet nog eens verschijnt. */
export function onthoudEenmaligeTipGetoond(
  sleutel: string,
  storage: Pick<Storage, 'setItem'> | null = opslag(),
): void {
  try {
    storage?.setItem(sleutel, '1')
  } catch {
    // Geen opslag: dan verschijnt de tip gewoon nog eens, niet erg.
  }
}
