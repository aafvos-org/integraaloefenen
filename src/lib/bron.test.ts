import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import {
  BRON_TABBLAD,
  BRONNEN,
  aanmeldGegevens,
  leesBron,
  padNaarAanmelden,
  scriptDatBronOnthoudt,
} from './bron'
import {
  BING_ZOEKDOMEIN,
  DUCKDUCKGO_ZOEKDOMEIN,
  ECOSIA_ZOEKDOMEIN,
  GOOGLE_ZOEKDOMEIN,
} from './google-herkomst'

describe('leesBron', () => {
  it('herkent de vaste woorden', () => {
    for (const bron of BRONNEN) {
      expect(leesBron(bron)).toBe(bron)
    }
  })

  it('negeert hoofdletters en spaties', () => {
    expect(leesBron('  YouTube ')).toBe('youtube')
  })

  it('laat de database precies dezelfde woorden toe', () => {
    const map = join(process.cwd(), 'supabase/migrations')
    const bestanden = readdirSync(map)
      .filter((naam) => naam.endsWith('.sql'))
      .sort()
    let laatste = ''
    for (const naam of bestanden) {
      const sql = readFileSync(join(map, naam), 'utf8')
      const match = sql.match(/bron in \(([^)]+)\)/)
      if (match) laatste = match[1]
    }
    const woorden = [...laatste.matchAll(/'([^']+)'/g)].map((treffer) => treffer[1])
    expect(woorden).toEqual([...BRONNEN])
  })

  it('negeert onbekende waarden, ook die van de bevestigingsmail', () => {
    expect(leesBron('bevestiging')).toBeNull()
    expect(leesBron('tiktok')).toBeNull()
    expect(leesBron('youtube extra')).toBeNull()
    expect(leesBron('')).toBeNull()
    expect(leesBron(null)).toBeNull()
    expect(leesBron(undefined)).toBeNull()
  })
})

describe('aanmeldGegevens', () => {
  it('zet naam en bron samen in de metadata', () => {
    expect(aanmeldGegevens('wiskunde', 'youtube')).toEqual({
      username: 'wiskunde',
      bron: 'youtube',
    })
  })

  it('laat een onbekende bron weg en een lege naam ook', () => {
    expect(aanmeldGegevens(null, 'klas')).toEqual({ bron: 'klas' })
    expect(aanmeldGegevens(null, null)).toBeUndefined()
  })
})

describe('padNaarAanmelden', () => {
  it('plakt de bron achter de aanmeldlink', () => {
    expect(padNaarAanmelden('/nl/registreren', 'docent')).toBe(
      '/nl/registreren?van=docent',
    )
  })

  it('laat de link met rust als er geen bron is', () => {
    expect(padNaarAanmelden('/registreren', null)).toBe('/registreren')
  })
})

describe('scriptDatBronOnthoudt', () => {
  it('noemt elk toegestaan woord en zet geen cookie', () => {
    const script = scriptDatBronOnthoudt()
    for (const bron of BRONNEN) expect(script).toContain(bron)
    expect(script).toContain('sessionStorage')
    expect(script).not.toContain('cookie')
    expect(script).not.toContain('bevestiging')
  })

  it('kijkt alleen naar de verwijzer als er geen ?van= is, en leest geen zoekopdracht', () => {
    const script = scriptDatBronOnthoudt()
    expect(script).toContain('document.referrer')
    expect(script).toContain('.hostname')
    expect(script).toContain('google')
    // Geen `.search` of `.href` op de verwijzer: alleen het domein, nooit de
    // zoekopdracht of het hele adres.
    expect(script).not.toContain('document.referrer.search')
  })

  it('gebruikt dezelfde zoekmachine-regels als in google-herkomst.ts (INT-896, INT-994)', () => {
    const script = scriptDatBronOnthoudt()
    const matches = [...script.matchAll(/\/(\^[^/]+)\/\.test\(h\)/g)].map((treffer) => treffer[1])
    expect(matches).toEqual([
      GOOGLE_ZOEKDOMEIN.source,
      BING_ZOEKDOMEIN.source,
      ECOSIA_ZOEKDOMEIN.source,
      DUCKDUCKGO_ZOEKDOMEIN.source,
    ])
  })

  it('onthoudt bron google bij een Bing-, Ecosia- of DuckDuckGo-verwijzer (INT-896, INT-994)', () => {
    const script = scriptDatBronOnthoudt()
    const draaiMetVerwijzer = (referrer: string) => {
      const opslag: Record<string, string> = {}
      const sessionStorage = { setItem: (k: string, v: string) => (opslag[k] = v) }
      const location = { search: '' }
      const document = { referrer }
      new Function('location', 'document', 'sessionStorage', script)(
        location,
        document,
        sessionStorage,
      )
      return opslag[BRON_TABBLAD]
    }
    expect(draaiMetVerwijzer('https://www.bing.com/search?q=integreren')).toBe('google')
    expect(draaiMetVerwijzer('https://www.ecosia.org/search?q=integreren')).toBe('google')
    expect(draaiMetVerwijzer('https://duckduckgo.com/?q=integreren')).toBe('google')
    expect(draaiMetVerwijzer('https://example.com')).toBeUndefined()
  })
})
