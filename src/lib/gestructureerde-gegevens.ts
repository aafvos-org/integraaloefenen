import { SITE_CONFIG } from '@/config/site'

type VraagAntwoord = { question: string; answer: string }

/**
 * Kaart voor zoekmachines op de startpagina: de site, de organisatie en de
 * veelgestelde vragen. De FAQ stond er al; de organisatie is erbij gekomen.
 */
export function startpaginaGegevens(siteUrl: string, faq: VraagAntwoord[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}#website`,
        url: siteUrl,
        name: SITE_CONFIG.domain,
      },
      {
        '@type': 'EducationalOrganization',
        '@id': `${siteUrl}#organisatie`,
        name: SITE_CONFIG.domain,
        url: siteUrl,
        inLanguage: 'nl',
      },
      {
        '@type': 'FAQPage',
        '@id': `${siteUrl}#faq`,
        mainEntity: faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  }
}

/**
 * Kaart voor /over: Aaf en de organisatie "Wiskunde met Aaf" erachter, met
 * `@id` en `url` op dit domein (INT-832). Zo ziet een chatbot op elke site
 * dezelfde afzender, met `sameAs` naar de andere twee sites en YouTube.
 */
export function overPaginaGegevens(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${siteUrl}#wiskunde-met-aaf`,
        name: 'Wiskunde met Aaf',
        url: siteUrl,
        sameAs: [
          'https://www.wiskundemetaaf.nl/',
          'https://www.afgeleideoefenen.nl/',
          'https://www.youtube.com/@WiskundeMetAaf',
        ],
        founder: { '@id': `${siteUrl}#aaf` },
      },
      {
        '@type': 'Person',
        '@id': `${siteUrl}#aaf`,
        name: 'Aaf',
        jobTitle: 'Docent wiskunde B',
        url: `${siteUrl}/nl/over`,
        worksFor: { '@id': `${siteUrl}#wiskunde-met-aaf` },
        sameAs: [
          'https://www.wiskundemetaaf.nl/nl/over',
          'https://www.youtube.com/@WiskundeMetAaf',
        ],
      },
    ],
  }
}

/** Kaart voor één theoriepagina: titel, adres en een korte beschrijving. */
export function leermiddel({
  titel,
  url,
  omschrijving,
}: {
  titel: string
  url: string
  omschrijving: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: titel,
    url,
    description: omschrijving,
    inLanguage: 'nl',
  }
}

/**
 * Zet "6:56" of "1:02:03" om naar een ISO 8601-duur ("PT6M56S", "PT1H2M3S").
 * `uploadDate` laten we weg: die datum houden we niet bij en hij is voor
 * Google's validator aanbevolen, niet verplicht.
 */
function duurNaarISO8601(duration: string): string {
  const delen = duration.split(':').map(Number)
  const [uren, minuten, seconden] =
    delen.length === 3 ? delen : [0, delen[0] ?? 0, delen[1] ?? 0]
  return `PT${uren ? `${uren}H` : ''}${minuten ? `${minuten}M` : ''}${seconden || (!uren && !minuten) ? `${seconden}S` : ''}`
}

/**
 * Kaart voor /uitleg-videos: elke video als `VideoObject` in een `ItemList`,
 * zodat Google ze als video-rich-result kan tonen (INT-1066).
 */
export function uitlegVideosGegevens(
  videos: { title: string; description: string; duration: string; youtubeId: string }[],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: videos.map((video, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'VideoObject',
        name: video.title,
        description: video.description,
        thumbnailUrl: `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`,
        contentUrl: `https://www.youtube.com/watch?v=${video.youtubeId}`,
        embedUrl: `https://www.youtube.com/embed/${video.youtubeId}`,
        duration: duurNaarISO8601(video.duration),
      },
    })),
  }
}

/**
 * Kaart voor één antwoordpagina: de vraag met het antwoord (voor het
 * zoekresultaat) en de vier stappen (voor de uitwerking).
 */
export function voorbeeldGegevens({
  url,
  vraag,
  antwoord,
  stappen,
}: {
  url: string
  vraag: string
  antwoord: string
  stappen: string[]
}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        url,
        inLanguage: 'nl',
        mainEntity: [
          {
            '@type': 'Question',
            name: vraag,
            acceptedAnswer: { '@type': 'Answer', text: antwoord },
          },
        ],
      },
      {
        '@type': 'HowTo',
        name: vraag,
        inLanguage: 'nl',
        step: stappen.map((text, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: `Stap ${i}`,
          text,
        })),
      },
    ],
  }
}
