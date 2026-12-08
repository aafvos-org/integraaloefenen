import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

describe('proberen-client klik op opgavetekst en formule (INT-504)', () => {
  it('focust het antwoordveld bij een klik, in plaats van niets te doen', () => {
    const bron = readFileSync(
      join(process.cwd(), "src/app/[locale]/proberen/[hoofdstuk]/proberen-client.tsx"),
      'utf8',
    )

    // Vóór deze fix stond data-geen-dode-klik alleen op de formule-div: dat
    // onderdrukte de meting (INT-434), maar een klik op de opdracht-tekst
    // ("Bepaal de primitieve van:") of de formule zelf deed nog steeds niets
    // (INT-504). Beide horen nu samen in één blok te zitten dat een klik
    // oppakt en het bestaande antwoordveld focust — zelfde patroon als
    // home-demo.tsx (INT-461).
    expect(bron).toMatch(/function focusAntwoord\(\) \{[\s\S]*?invoer\.current\?\.focus\(\)/)
    expect(bron).toMatch(
      /data-geen-dode-klik\s*\n\s*onClick=\{focusAntwoord\}[\s\S]{0,400}\{t\(opdracht\)\}[\s\S]{0,400}<OpgaveTekst/,
    )
  })
})

describe('proberen-client klik op formule in de uitwerking (INT-580)', () => {
  it('markeert het goede antwoord en de uitwerkingsstappen als geen dode klik', () => {
    const bron = readFileSync(
      join(process.cwd(), "src/app/[locale]/proberen/[hoofdstuk]/proberen-client.tsx"),
      'utf8',
    )

    // Na het tonen van de uitwerking bevat de kaart twee formuleblokken die
    // geen invoerveld hebben om naar te focussen: "Juiste antwoord" en de
    // genummerde stappenlijst (RichMath/KaTeX). Zonder data-geen-dode-klik
    // telt de meting een tik daarop als dode klik (zie INT-434 voor hetzelfde
    // patroon bij de opgavetekst).
    expect(bron).toMatch(
      /data-geen-dode-klik[\s\S]{0,120}Juiste antwoord[\s\S]{0,200}<GoedAntwoord/,
    )
    expect(bron).toMatch(
      /data-geen-dode-klik[\s\S]{0,150}\{t\('stepsTitle'\)\}[\s\S]{0,600}<RichMath/,
    )
  })
})

describe('proberen-client onthoudt de echte bron bij aanmelden (INT-767)', () => {
  it('gebruikt bronUitTabblad in plaats van de bron hardcoded op "proberen" te zetten', () => {
    const bron = readFileSync(
      join(process.cwd(), "src/app/[locale]/proberen/[hoofdstuk]/proberen-client.tsx"),
      'utf8',
    )

    // Vóór deze fix riep de pagina padNaarAanmelden('/registreren', 'proberen')
    // aan: elke registratie vanuit de proefsom kreeg dus altijd bron
    // "proberen", ook als de leerling via /nl/inloggen?van=inloggen binnenkwam
    // (INT-751). Nu leest de pagina de bron die het tabblad al onthield, met
    // "proberen" alleen nog als terugval voor wie rechtstreeks vanaf de
    // homepage start.
    expect(bron).not.toMatch(/padNaarAanmelden\(['"]\/registreren['"],\s*['"]proberen['"]\)/)
    expect(bron).toMatch(/bronUitTabblad\(\)\s*\?\?\s*['"]proberen['"]/)
    expect(bron).toMatch(/padNaarAanmelden\(['"]\/registreren['"],\s*bron\)/)
  })
})

describe('proberen-client klik op het succesvlak na een goed antwoord (INT-615)', () => {
  it('stuurt een tik op "Goed!" of het vlak eromheen ook naar de volgende som', () => {
    const bron = readFileSync(
      join(process.cwd(), "src/app/[locale]/proberen/[hoofdstuk]/proberen-client.tsx"),
      'utf8',
    )

    // Vóór deze fix werkte alleen de knop zelf: een tik op het groene vlak of
    // op de tekst "Goed!" deed niets (dode klik, zie INT-609). Het vlak krijgt
    // nu dezelfde onClick als de knop, plus data-geen-dode-klik — zelfde
    // patroon als focusAntwoord hierboven (INT-504).
    expect(bron).toMatch(
      /data-geen-dode-klik\s*\n\s*onClick=\{verder\}[\s\S]{0,200}\{t\('correct'\)\}/,
    )

    // De knop zelf mag geen eigen onClick meer hebben: anders bubbelt een tik
    // erop naar het vlak eromheen en wordt verder() twee keer aangeroepen,
    // waardoor er een som wordt overgeslagen.
    const goedBlok = bron.slice(bron.indexOf("soort === 'goed'"))
    const knopBlok = goedBlok.slice(0, goedBlok.indexOf('</div>'))
    expect(knopBlok).not.toMatch(/data-meet="proberen-volgende"[^>]*onClick=/)
    expect(knopBlok).not.toMatch(/onClick=\{verder\}[^>]*data-meet="proberen-volgende"/)
  })
})

describe('proberen-client knop "Doorgaan met Google" op klaar-scherm en bewaar-balk (INT-993)', () => {
  it('geeft de eigen bron mee aan GoogleKnop, in plaats van alleen op ?van= in de adresregel te vertrouwen', () => {
    const bron = readFileSync(
      join(process.cwd(), "src/app/[locale]/proberen/[hoofdstuk]/proberen-client.tsx"),
      'utf8',
    )

    // Zonder bron-prop leest GoogleKnop zelf ?van= uit de adresregel (zie
    // google-knop.tsx) — maar op /proberen staat die meestal niet, want deze
    // pagina gebruikt bronUitTabblad() (INT-767), niet de adresregel. Elke
    // <GoogleKnop> op deze pagina moet dus zelf `bron={bron}` meegeven,
    // anders mist de OAuth-callback `bron=proberen` (Controleur-fout op PR
    // #198).
    const googleKnopAanroepen = bron.match(/<GoogleKnop\b[\s\S]*?\/>/g) ?? []
    expect(googleKnopAanroepen.length).toBeGreaterThanOrEqual(2)
    for (const aanroep of googleKnopAanroepen) {
      expect(aanroep).toMatch(/bron=\{bron\}/)
    }
  })

  it('houdt de "Liever met e-mail?"-link in de bewaar-balk minstens 44px hoog', () => {
    const bron = readFileSync(
      join(process.cwd(), "src/app/[locale]/proberen/[hoofdstuk]/proberen-client.tsx"),
      'utf8',
    )

    // Op het klaar-scherm had deze link al min-h-11, maar in de sticky
    // bewaar-balk ontbrak die klasse: op een telefoon was de link daar
    // kleiner dan de duim-maat van ~44px (Controleur-fout op PR #198).
    const bewaarBalkBlok = bron.slice(bron.indexOf('bewaarBalkZichtbaar &&'))
    const linkBlok = bewaarBalkBlok.slice(
      bewaarBalkBlok.indexOf('Liever met e-mail?') - 300,
      bewaarBalkBlok.indexOf('Liever met e-mail?'),
    )
    expect(linkBlok).toMatch(/min-h-11/)
  })
})
