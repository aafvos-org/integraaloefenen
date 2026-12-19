import { describe, expect, it } from 'vitest'

import { magEersteMeesterTipTonen, onthoudEersteMeesterTipGetoond } from './meester-tip'

/** Nep-opslag met dezelfde vorm als localStorage, zonder een browser nodig te hebben. */
function nepOpslag(): Storage {
  const data = new Map<string, string>()
  return {
    getItem: (sleutel: string) => data.get(sleutel) ?? null,
    setItem: (sleutel: string, waarde: string) => void data.set(sleutel, waarde),
  } as Storage
}

describe('eerste-meester-tip', () => {
  it('mag getoond worden bij het eerste keer meester worden van een onderwerp', () => {
    expect(magEersteMeesterTipTonen(nepOpslag())).toBe(true)
  })

  it('mag niet nog eens getoond worden bij een volgend onderwerp op hetzelfde apparaat', () => {
    const opslag = nepOpslag()
    expect(magEersteMeesterTipTonen(opslag)).toBe(true)
    onthoudEersteMeesterTipGetoond(opslag)

    // Een volgend onderwerp dat meester wordt, in dezelfde of een nieuwe sessie: de vlag staat al.
    expect(magEersteMeesterTipTonen(opslag)).toBe(false)
  })

  it('zonder opslag (bijv. privévenster) blokkeert niets, maar onthoudt ook niets', () => {
    expect(magEersteMeesterTipTonen(null)).toBe(true)
    expect(() => onthoudEersteMeesterTipGetoond(null)).not.toThrow()
  })
})
