/**
 * Of de tip "Stuur dit naar een klasgenoot" nog getoond mag worden na een
 * goed nagekeken antwoord op `/oefenen` (INT-811).
 *
 * Een vlag in localStorage, geen cookie: zodra de tip één keer getoond is
 * (het allereerste goede antwoord op dit apparaat), onthouden we dat voor
 * altijd en verschijnt hij niet nog eens.
 */

import { magEenmaligeTipTonen, onthoudEenmaligeTipGetoond, opslag } from './eenmalige-tip-vlag'

const SLEUTEL = 'integraal-eerste-goed-deel-getoond'

/** Of de tip nog niet eerder getoond is op dit apparaat. */
export function magEersteGoedeTipTonen(storage: Pick<Storage, 'getItem'> | null = opslag()): boolean {
  return magEenmaligeTipTonen(SLEUTEL, storage)
}

/** Onthoudt dat de tip getoond is, zodat hij niet nog eens verschijnt. */
export function onthoudEersteGoedeTipGetoond(
  storage: Pick<Storage, 'setItem'> | null = opslag(),
): void {
  onthoudEenmaligeTipGetoond(SLEUTEL, storage)
}
