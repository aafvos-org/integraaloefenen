import { describe, expect, it } from 'vitest'

import { leermiddel, overPaginaGegevens, startpaginaGegevens } from './gestructureerde-gegevens'

describe('gestructureerde gegevens', () => {
  it('zet op de startpagina de site, de organisatie en de vragen', () => {
    const ruw = JSON.stringify(
      startpaginaGegevens('https://integraaloefenen.nl', [
        { question: 'Is het gratis?', answer: 'Ja.' },
      ]),
    )
    const data = JSON.parse(ruw) as {
      '@graph': Array<{ '@type': string; name?: string; inLanguage?: string; mainEntity?: unknown[] }>
    }

    const types = data['@graph'].map((blok) => blok['@type'])
    expect(types).toEqual(['WebSite', 'EducationalOrganization', 'FAQPage'])

    const organisatie = data['@graph'][1]
    expect(organisatie.name).toBe('integraaloefenen.nl')
    expect(organisatie.inLanguage).toBe('nl')
    expect(data['@graph'][2].mainEntity).toHaveLength(1)
  })

  it('zet op /over Aaf en Wiskunde met Aaf met onderlinge verwijzingen', () => {
    const data = JSON.parse(
      JSON.stringify(overPaginaGegevens('https://integraaloefenen.nl')),
    ) as {
      '@graph': Array<{
        '@type': string
        '@id': string
        name: string
        url: string
        sameAs?: string[]
        founder?: { '@id': string }
        worksFor?: { '@id': string }
      }>
    }

    const types = data['@graph'].map((blok) => blok['@type'])
    expect(types).toEqual(['Organization', 'Person'])

    const organisatie = data['@graph'][0]
    expect(organisatie.name).toBe('Wiskunde met Aaf')
    expect(organisatie.url).toBe('https://integraaloefenen.nl')
    expect(organisatie.founder).toEqual({ '@id': 'https://integraaloefenen.nl#aaf' })

    const aaf = data['@graph'][1]
    expect(aaf.name).toBe('Aaf')
    expect(aaf.url).toBe('https://integraaloefenen.nl/nl/over')
    expect(aaf.worksFor).toEqual({ '@id': 'https://integraaloefenen.nl#wiskunde-met-aaf' })
  })

  it('beschrijft een theoriepagina als leermiddel', () => {
    const data = JSON.parse(
      JSON.stringify(
        leermiddel({
          titel: 'K3 Primitieven',
          url: 'https://integraaloefenen.nl/nl/theorie/k3',
          omschrijving: 'Korte uitleg over primitiveren.',
        }),
      ),
    ) as { '@type': string; name: string; url: string; description: string; inLanguage: string }

    expect(data['@type']).toBe('LearningResource')
    expect(data.name).toBe('K3 Primitieven')
    expect(data.url).toContain('/nl/theorie/k3')
    expect(data.description).toBe('Korte uitleg over primitiveren.')
    expect(data.inLanguage).toBe('nl')
  })
})