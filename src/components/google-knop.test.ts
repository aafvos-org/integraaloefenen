import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

describe('GoogleKnop geeft een eigen bron-prop voorrang boven ?van= in de adresregel (INT-993)', () => {
  it('leest ?van= alleen als terugval, niet als de bron-prop expliciet is meegegeven', () => {
    const bron = readFileSync(join(process.cwd(), 'src/components/google-knop.tsx'), 'utf8')

    // Op /registreren en /inloggen geeft niemand de prop mee (bron is dan
    // undefined), dus die blijven ?van= uit de adresregel lezen zoals altijd.
    // Een pagina die de bron al zelf kent — zoals /proberen, via
    // bronUitTabblad() (INT-767) — geeft hem expliciet door, en dat moet dan
    // voorrang krijgen boven de adresregel, anders mist de OAuth-callback de
    // bron (Controleur-fout op PR #198).
    expect(bron).toMatch(
      /const gevondenBron =\s*\n?\s*bron !== undefined \? bron : leesBron\(/,
    )
    expect(bron).toMatch(/if \(gevondenBron\) terug\.searchParams\.set\('bron', gevondenBron\)/)
  })
})
