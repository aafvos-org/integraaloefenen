import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

describe('study-card: eerste-goede-tip (INT-811)', () => {
  it('sluitknop heeft een duimvriendelijk tikgebied van minstens 44px', () => {
    const bron = readFileSync(
      join(process.cwd(), 'src/app/[locale]/oefenen/study-card.tsx'),
      'utf8',
    )
    const vanaf = bron.indexOf('deelTipSluiten')
    expect(vanaf).toBeGreaterThan(-1)
    const sluitknop = bron.slice(vanaf, bron.indexOf('</button>', vanaf))

    expect(sluitknop).toMatch(/\b(?:h-11|min-h-11|size-11)\b/)
    expect(sluitknop).toMatch(/\b(?:w-11|min-w-11|size-11)\b/)
  })
})

describe('study-card: eerste-meester-tip (INT-1037)', () => {
  it('sluitknop heeft een duimvriendelijk tikgebied van minstens 44px', () => {
    const bron = readFileSync(
      join(process.cwd(), 'src/app/[locale]/oefenen/study-card.tsx'),
      'utf8',
    )
    const vanaf = bron.indexOf('meesterTipSluiten')
    expect(vanaf).toBeGreaterThan(-1)
    const sluitknop = bron.slice(vanaf, bron.indexOf('</button>', vanaf))

    expect(sluitknop).toMatch(/\b(?:h-11|min-h-11|size-11)\b/)
    expect(sluitknop).toMatch(/\b(?:w-11|min-w-11|size-11)\b/)
  })

  it('tip hangt af van het losse meester-tip-mechanisme, niet van eerste-goede-tip', () => {
    const bron = readFileSync(
      join(process.cwd(), 'src/app/[locale]/oefenen/study-card.tsx'),
      'utf8',
    )
    expect(bron).toMatch(/from '@\/lib\/meester-tip'/)
    expect(bron).toMatch(/result\.justMastered && magEersteMeesterTipTonen\(\)/)
  })

  it('gebruikt de overgang naar meester (justMastered), niet de huidige status (mastered)', () => {
    // result.mastered blijft waar bij elk goed antwoord binnen een onderdeel
    // dat al lang meester was (zie progress.ts: eenmaal beheerst blijft
    // beheerst). De tip hoort alleen bij de echte overgang te verschijnen.
    const bron = readFileSync(
      join(process.cwd(), 'src/app/[locale]/oefenen/study-card.tsx'),
      'utf8',
    )
    expect(bron).not.toMatch(/result\.mastered && magEersteMeesterTipTonen\(\)/)
  })
})
