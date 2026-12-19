import { describe, expect, it } from 'vitest'

import { bestemmingNaInloggen, leesProbeerHoofdstuk } from './proberen-hoofdstuk'

describe('bestemmingNaInloggen (INT-1036)', () => {
  it('stuurt wie net /proberen/primitieve deed na het inloggen naar hoofdstuk primitieve, niet naar het lege dashboard', () => {
    expect(bestemmingNaInloggen('nl', 'primitieve')).toBe('/nl/theorie/primitieve')
  })

  it('gaat gewoon naar /dashboard zonder onthouden hoofdstuk', () => {
    expect(bestemmingNaInloggen('nl', null)).toBe('/nl/dashboard')
    expect(bestemmingNaInloggen('nl', undefined)).toBe('/nl/dashboard')
    expect(bestemmingNaInloggen('nl', '')).toBe('/nl/dashboard')
  })

  it('negeert een verzonnen of geknoeide waarde en valt terug op /dashboard', () => {
    expect(bestemmingNaInloggen('nl', 'onbestaand-hoofdstuk')).toBe('/nl/dashboard')
  })
})

describe('leesProbeerHoofdstuk', () => {
  it('herkent alle echte theoriehoofdstukken', () => {
    expect(leesProbeerHoofdstuk('k3')).toBe('k3')
    expect(leesProbeerHoofdstuk('substitutiemethode')).toBe('substitutiemethode')
  })

  it('negeert hoofdletters en spaties, net als leesBron', () => {
    expect(leesProbeerHoofdstuk('  Primitieve ')).toBe('primitieve')
  })

  it('negeert onbekende of lege waarden', () => {
    expect(leesProbeerHoofdstuk('oefenen')).toBeNull()
    expect(leesProbeerHoofdstuk('')).toBeNull()
    expect(leesProbeerHoofdstuk(null)).toBeNull()
    expect(leesProbeerHoofdstuk(undefined)).toBeNull()
  })
})
