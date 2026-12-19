/**
 * Of de tip "Stuur dit naar een klasgenoot" nog getoond mag worden na het
 * voor het eerst meester maken van een onderwerp (INT-1037).
 *
 * Een tweede, los moment naast `deel-tip.ts` (INT-811): dat toont de tip na
 * het allereerste goede antwoord, dit toont hem bij een duidelijker gevoel
 * van prestatie — het eerste onderwerp dat helemaal afgerond is. Eigen
 * sleutel in localStorage, geen cookie: zodra deze tip één keer getoond is,
 * onthouden we dat voor altijd en verschijnt hij niet nog eens, ook niet bij
 * een volgend onderwerp op hetzelfde apparaat.
 */

const SLEUTEL = 'integraal-eerste-meester-deel-getoond'

function opslag(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    // Privévenster met alles dicht: dan is er geen opslag.
    return null
  }
}

/** Of de tip nog niet eerder getoond is op dit apparaat. */
export function magEersteMeesterTipTonen(storage: Pick<Storage, 'getItem'> | null = opslag()): boolean {
  try {
    return storage?.getItem(SLEUTEL) !== '1'
  } catch {
    return false
  }
}

/** Onthoudt dat de tip getoond is, zodat hij niet nog eens verschijnt. */
export function onthoudEersteMeesterTipGetoond(
  storage: Pick<Storage, 'setItem'> | null = opslag(),
): void {
  try {
    storage?.setItem(SLEUTEL, '1')
  } catch {
    // Geen opslag: dan verschijnt de tip gewoon nog eens, niet erg.
  }
}
