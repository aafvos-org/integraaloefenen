import { describe, expect, it } from 'vitest'

import {
  leermiddel,
  overPaginaGegevens,
  startpaginaGegevens,
  uitlegVideosGegevens,
} from './gestructureerde-gegevens'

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

  it('zet op /uitleg-videos elke video als VideoObject in een ItemList', () => {
    const data = JSON.parse(
      JSON.stringify(
        uitlegVideosGegevens([
          {
            title: 'K.1A — Primitiveren met de kettingregel',
            description: 'Uitleg over substitutie.',
            duration: '6:56',
            youtubeId: 'VC22q6hNci0',
          },
          {
            title: 'Short: de primitieve van ln(x) is niet 1/x',
            description: 'Een veelgemaakte verwisseling.',
            duration: '0:30',
            youtubeId: 'gnw1Ipv9baQ',
          },
        ]),
      ),
    ) as {
      '@type': string
      itemListElement: Array<{
        '@type': string
        position: number
        item: {
          '@type': string
          name: string
          description: string
          thumbnailUrl: string
          contentUrl: string
          embedUrl: string
          duration: string
        }
      }>
    }

    expect(data['@type']).toBe('ItemList')
    expect(data.itemListElement).toHaveLength(2)

    const eerste = data.itemListElement[0]
    expect(eerste.position).toBe(1)
    expect(eerste.item['@type']).toBe('VideoObject')
    expect(eerste.item.name).toBe('K.1A — Primitiveren met de kettingregel')
    expect(eerste.item.thumbnailUrl).toBe('https://i.ytimg.com/vi/VC22q6hNci0/hqdefault.jpg')
    expect(eerste.item.contentUrl).toBe('https://www.youtube.com/watch?v=VC22q6hNci0')
    expect(eerste.item.embedUrl).toBe('https://www.youtube.com/embed/VC22q6hNci0')
    expect(eerste.item.duration).toBe('PT6M56S')

    const tweede = data.itemListElement[1]
    expect(tweede.position).toBe(2)
    expect(tweede.item.duration).toBe('PT30S')
  })
})