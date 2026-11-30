/**
 * De klikmeting in de browser.
 *
 * Dit bestand wordt pas na de eerste weergave ingeladen (zie
 * src/components/klikmeting.tsx), zodat de pagina er niet trager van wordt.
 * Het verzamelt een paar seconden en stuurt dan één pakketje met
 * `navigator.sendBeacon` naar /api/meet.
 *
 * Geen cookie. Het id van dit bezoek staat in `sessionStorage` en verdwijnt
 * als het tabblad dichtgaat. Een bezoeker zonder account krijgt niets
 * blijvends mee. Wie ingelogd is, krijgt op de server een schuilnaam; die
 * berekening gebeurt niet hier en het user_id gaat niet mee over de lijn.
 *
 * Uit invoervelden lezen we nooit een waarde of een ingetypte tekst.
 */

import { teltAlsDodeKlik } from './dode-klik'
import {
  apparaatVoorSessie,
  isBeheerpad,
  schoonPad,
  verwijzerDomein,
  MAX_PER_PAKKET,
  MAX_PER_UUR,
  MAX_VOLGNUMMER,
  SCROLLDIEPTES,
  type Apparaat,
  type RuweGebeurtenis,
  type RuwPakket,
  type Soort,
} from './gebeurtenis'
import { legeWoedestaat, volgendeWoedestaat, type Woedestaat } from './woede-klik'
import { metenIsUitgezet } from './voorkeur'
import { heeftInlogsessie } from '@/lib/supabase/sessie-cookie'
import { NIEUWE_REGISTRATIE_PARAM } from '@/lib/google-login'

const ROUTE = '/api/meet'

/** Sleutels in de opslag van dit tabblad. Geen cookie. */
const SLEUTEL_SESSIE = 'integraal-meet-sessie'
const SLEUTEL_VOLGNUMMER = 'integraal-meet-nr'
const SLEUTEL_UURVENSTER = 'integraal-meet-uur'
const SLEUTEL_INGELOGD = 'integraal-meet-ingelogd'
const SLEUTEL_VAN = 'integraal-meet-van'
const SLEUTEL_UTM = 'integraal-meet-utm'
const SLEUTEL_APPARAAT = 'integraal-meet-apparaat'

/** Hoe lang we verzamelen voordat er een pakketje weggaat. */
const WACHT_MS = 3000

/**
 * Hoe lang we wachten voordat we een klik die nergens op landde een dode klik
 * noemen. Lang genoeg om een dubbelklik af te laten maken — pas daarna staat
 * het woord geselecteerd en weten we dat het lezen was en geen mislukte klik.
 */
const SELECTIE_MS = 350

const buffer: RuweGebeurtenis[] = []
let gestart = false
let timer: number | null = null
let laatstePad: string | null = null
let gehaaldeScroll = new Set<number>()
let woede: Woedestaat = legeWoedestaat()
let dodeKlikTimer: number | null = null
let wachtendDoel: string | null = null

/** Een id dat alleen in dit tabblad bestaat. */
function nieuwSessieId(): string {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

function lees(sleutel: string): string | null {
  try {
    return sessionStorage.getItem(sleutel)
  } catch {
    return null
  }
}

function schrijf(sleutel: string, waarde: string): void {
  try {
    sessionStorage.setItem(sleutel, waarde)
  } catch {
    // Geen opslag (privévenster met alles dicht): dan meten we niet.
  }
}

function sessieId(): string | null {
  const bestaand = lees(SLEUTEL_SESSIE)
  if (bestaand && /^[a-f0-9]{16,40}$/.test(bestaand)) return bestaand
  const nieuw = nieuwSessieId()
  schrijf(SLEUTEL_SESSIE, nieuw)
  return lees(SLEUTEL_SESSIE) === nieuw ? nieuw : null
}

/**
 * Het apparaat voor dit bezoek. Eenmaal bepaald blijft het staan voor de rest
 * van de sessie, ook als de schermbreedte daarna verandert — zie
 * `apparaatVoorSessie`.
 */
function apparaat(): Apparaat {
  const waarde = apparaatVoorSessie(lees(SLEUTEL_APPARAAT), window.innerWidth)
  schrijf(SLEUTEL_APPARAAT, waarde)
  return waarde
}

/**
 * Het volgende volgnummer binnen dit bezoek. Het telt door over een herlaadactie
 * heen, zodat de route op volgorde te leggen is.
 */
function volgendVolgnummer(): number | null {
  const huidig = Number(lees(SLEUTEL_VOLGNUMMER) ?? '0')
  const volgend = (Number.isInteger(huidig) && huidig > 0 ? huidig : 0) + 1
  if (volgend > MAX_VOLGNUMMER) return null
  schrijf(SLEUTEL_VOLGNUMMER, String(volgend))
  return volgend
}

/** Hoogstens MAX_PER_UUR gebeurtenissen per uur, ook als er van alles misgaat. */
function binnenUurgrens(): boolean {
  const nu = Date.now()
  let begin = nu
  let aantal = 0
  const opgeslagen = lees(SLEUTEL_UURVENSTER)
  if (opgeslagen) {
    const [ruwBegin, ruwAantal] = opgeslagen.split(':')
    const geparsteBegin = Number(ruwBegin)
    const geparstAantal = Number(ruwAantal)
    if (
      Number.isFinite(geparsteBegin) &&
      Number.isFinite(geparstAantal) &&
      nu - geparsteBegin < 60 * 60 * 1000
    ) {
      begin = geparsteBegin
      aantal = geparstAantal
    }
  }
  if (aantal >= MAX_PER_UUR) return false
  schrijf(SLEUTEL_UURVENSTER, `${begin}:${aantal + 1}`)
  return true
}

/**
 * Of we op deze computer mogen meten. De e2e-tests en een lokale dev-server
 * tellen niet mee; die zouden de cijfers vervuilen. Hetzelfde geldt voor een
 * apparaat met de schakelaar uit (INT-554): zie src/lib/meten/voorkeur.ts.
 */
function magMeten(): boolean {
  if (typeof window === 'undefined') return false
  if (navigator.webdriver) return false
  if (typeof navigator.sendBeacon !== 'function') return false
  if (metenIsUitgezet()) return false
  const host = location.hostname
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    host.endsWith('.local')
  ) {
    return false
  }
  return true
}

function huidigPad(): string | null {
  const pad = schoonPad(location.pathname)
  if (pad === null || isBeheerpad(pad)) return null
  return pad
}

function noteer(soort: Soort, doel?: string | null, scrolldiepte?: number): void {
  // Nogmaals kijken, niet alleen bij start(): de schakelaar kan ook omgaan
  // terwijl dit tabblad al meet (?meten=uit, of de beheerder die inlogt).
  if (metenIsUitgezet()) return
  const pad = huidigPad()
  if (pad === null) return
  if (!binnenUurgrens()) return
  const volgnummer = volgendVolgnummer()
  if (volgnummer === null) return

  buffer.push({
    n: volgnummer,
    k: soort,
    p: pad,
    d: doel ?? null,
    w: scrolldiepte ?? null,
    t: Date.now(),
  })

  if (buffer.length >= MAX_PER_PAKKET) {
    verstuur()
    return
  }
  if (timer === null) {
    timer = window.setTimeout(verstuur, WACHT_MS)
  }
}

/**
 * Waar dit bezoek vandaan kwam: `?van=` en `?utm_source=` zoals ze in het
 * adres stonden toen de bezoeker binnenkwam.
 *
 * We onthouden ze in de opslag van dit tabblad, net als `integraal-bron` dat
 * doet. Dat moet: een pakketje gaat pas een paar seconden later weg, en dan
 * is de bezoeker vaak al een pagina verder en staan die parameters niet meer
 * in het adres. De eerste waarde wint, zodat een link verderop de herkomst
 * van het bezoek niet overschrijft.
 */
function onthoudHerkomst(): void {
  try {
    const parameters = new URLSearchParams(location.search)
    for (const [naam, sleutel] of [
      ['van', SLEUTEL_VAN],
      ['utm_source', SLEUTEL_UTM],
    ] as const) {
      const waarde = parameters.get(naam)
      if (waarde && lees(sleutel) === null) schrijf(sleutel, waarde.slice(0, 40))
    }
  } catch {
    // Geen opslag of een kapot adres: dan weten we de herkomst niet.
  }
}

function verstuur(): void {
  // Gaat het tabblad dicht, dan krijgt een wachtende dode klik geen kans meer.
  rondDodeKlikAf()
  if (timer !== null) {
    window.clearTimeout(timer)
    timer = null
  }
  if (buffer.length === 0) return

  const sessie = sessieId()
  if (sessie === null) {
    buffer.length = 0
    return
  }

  const pakket: RuwPakket = {
    s: sessie,
    a: apparaat(),
    v: verwijzerDomein(document.referrer, location.hostname),
    b: lees(SLEUTEL_VAN),
    u: lees(SLEUTEL_UTM),
    g: buffer.splice(0, MAX_PER_PAKKET),
  }

  try {
    const verstuurd = navigator.sendBeacon(
      ROUTE,
      new Blob([JSON.stringify(pakket)], { type: 'application/json' }),
    )
    // Lukt het niet (te groot, of de browser weigert), dan laten we het los.
    // Een meting is nooit belangrijk genoeg om opnieuw te proberen.
    if (!verstuurd) return
  } catch {
    // Stil: de leerling mag hier niets van merken.
  }
}

// ── Wat we opvangen ──────────────────────────────────────────────────────────

/**
 * De naam van wat er aangeklikt is. Bij voorkeur de vaste naam uit
 * `data-meet`; anders het soort element met de zichtbare tekst erachter.
 * Uit een invoerveld halen we nooit de inhoud.
 */
function doelVan(element: Element): string {
  const metNaam = element.closest<HTMLElement>('[data-meet]')
  const naam = metNaam?.dataset.meet?.trim()
  if (naam) return naam

  const tag = element.tagName.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return tag
  if (element.closest('input, textarea, select, [contenteditable]')) return tag

  const tekst = (element.textContent ?? '').replace(/\s+/g, ' ').trim()
  return tekst ? `${tag}: ${tekst.slice(0, 40)}` : tag
}

/**
 * Waar een klik iets doet. Invoervelden horen er ook bij: wie in het
 * antwoordveld tikt om te typen, doet precies wat de bedoeling is. Telden we
 * dat als dode klik, dan zou dat lijken op een stuk scherm terwijl er niets
 * mis is.
 */
const KLIKBAAR =
  'a, button, summary, label, input, textarea, select, [role="button"], [role="link"], [role="tab"], [onclick], [contenteditable]:not([contenteditable="false"])'

/** Een veld waar je in typt. Daar is een paar keer tikken heel gewoon. */
const INVOERVELD = 'input, textarea, [contenteditable]:not([contenteditable="false"])'

/**
 * Handmatig uitgezonderde plekken, zie `Klikcontext.uitgezonderd` in
 * `dode-klik.ts`: een wiskundeformule en de rand van het formuletoetsenbord.
 */
const GEEN_DODE_KLIK = '[data-geen-dode-klik]'

/**
 * Of een klik in een invoerveld landt, of op het label eromheen (INT-616).
 * Een `<label>` die een veld omvat — zie `login-form.tsx` en `ui.tsx` —
 * focust dat veld al bij een tik op de tekst. Dat werkt, dus telt net als een
 * tik in het veld zelf niet als woede.
 */
function landtOpInvoerveldOfLabel(element: Element): boolean {
  if (element.closest(INVOERVELD) !== null) return true
  const label = element.closest('label')
  return label !== null && label.querySelector(INVOERVELD) !== null
}

/** Of er op dit moment tekst geselecteerd staat. */
function heeftSelectie(): boolean {
  try {
    const selectie = window.getSelection()
    return selectie !== null && !selectie.isCollapsed && selectie.toString().trim() !== ''
  } catch {
    return false
  }
}

/** Vergeet een klik die nog op beoordeling wacht, en geeft zijn doel terug. */
function pakWachtendeKlik(): string | null {
  if (dodeKlikTimer !== null) {
    window.clearTimeout(dodeKlikTimer)
    dodeKlikTimer = null
  }
  const doel = wachtendDoel
  wachtendDoel = null
  return doel
}

/**
 * Beoordeelt de laatste klik die nergens op landde, nu het klikgebaar klaar
 * is. Staat er inmiddels tekst geselecteerd, dan was het lezen.
 */
function rondDodeKlikAf(): void {
  const doel = pakWachtendeKlik()
  if (doel === null) return
  if (heeftSelectie()) return
  noteer('dode_klik', doel)
}

function opKlik(gebeurtenis: MouseEvent): void {
  const doelElement = gebeurtenis.target
  if (!(doelElement instanceof Element)) return

  const klikbaar = doelElement.closest(KLIKBAAR)
  const doel = doelVan(klikbaar ?? doelElement)
  const selectie = heeftSelectie()

  if (klikbaar) {
    // Een klik die wél ergens op landt kan een pagina openen. Dan hoort een
    // dode klik van een tel geleden niet meer bij de pagina die zo komt.
    pakWachtendeKlik()
    noteer('klik', doel)
  } else if (
    teltAlsDodeKlik({
      tag: doelElement.tagName.toLowerCase(),
      klikbaar: false,
      // Slepen over een zin is hier al te zien; een dubbelklik pas straks.
      selectie,
      uitgezonderd: doelElement.closest(GEEN_DODE_KLIK) !== null,
    })
  ) {
    // Wachten tot een eventuele dubbelklik af is. Een tweede klik vervangt de
    // eerste, zodat één gebaar hoogstens één dode klik oplevert.
    if (dodeKlikTimer !== null) window.clearTimeout(dodeKlikTimer)
    wachtendDoel = doel
    dodeKlikTimer = window.setTimeout(rondDodeKlikAf, SELECTIE_MS)
  }

  // Drie klikken binnen een seconde, bijna op dezelfde plek: iemand is aan
  // het rammen omdat er niets gebeurt.
  const stap = volgendeWoedestaat(woede, {
    x: gebeurtenis.clientX,
    y: gebeurtenis.clientY,
    t: Date.now(),
    invoerveld: landtOpInvoerveldOfLabel(doelElement),
    selectie,
  })
  woede = stap.staat
  if (stap.melden) noteer('woedeklik', doel)
}

function opScroll(): void {
  const totaal = document.documentElement.scrollHeight
  if (totaal <= 0) return
  // Hoe ver de onderkant van het venster staat, in procenten van de pagina.
  // Past de pagina in één scherm, dan is dat meteen 100%.
  const diepte = ((window.scrollY + window.innerHeight) / totaal) * 100
  for (const grens of SCROLLDIEPTES) {
    if (diepte >= grens && !gehaaldeScroll.has(grens)) {
      gehaaldeScroll.add(grens)
      noteer('scroll', null, grens)
    }
  }
}

/** Alleen de naam van de fout en de eerste woorden. Geen stacktrace. */
function opFout(gebeurtenis: ErrorEvent): void {
  const bericht = gebeurtenis.message || 'onbekende fout'
  noteer('fout', bericht.slice(0, 60))
}

function opAfgewezenBelofte(gebeurtenis: PromiseRejectionEvent): void {
  const reden = gebeurtenis.reason
  const bericht =
    reden instanceof Error ? reden.message : typeof reden === 'string' ? reden : 'belofte afgewezen'
  noteer('fout', `belofte: ${bericht.slice(0, 50)}`)
}

/**
 * Is er in dit bezoek ingelogd?
 *
 * We kijken alleen of de inlogcookie er nu wél is en net nog niet. Zo is de
 * weg naar een account te volgen zonder te weten wie er inlogt. Komt iemand
 * de volgende dag in een nieuw tabblad terug, dan is hij al ingelogd bij de
 * eerste pagina: dat is geen inlogmoment en telt dus niet mee.
 */
function kijkNaarInloggen(): void {
  const nu = heeftInlogsessie(
    document.cookie.split(';').map((deel) => ({ name: deel.split('=')[0]?.trim() ?? '' })),
  )
  const eerder = lees(SLEUTEL_INGELOGD)
  schrijf(SLEUTEL_INGELOGD, nu ? 'ja' : 'nee')
  if (eerder === 'nee' && nu) noteer('ingelogd')
}

/**
 * Is er net een nieuw Google-account aangemaakt? `/auth/callback` zet dat één
 * keer in de adresregel (INT-909); hier lezen we het en halen het meteen weer
 * weg, zodat een herlaadactie niet nogmaals telt.
 */
function kijkNaarGoogleRegistratie(): void {
  const params = new URLSearchParams(window.location.search)
  if (params.get(NIEUWE_REGISTRATIE_PARAM) !== '1') return
  params.delete(NIEUWE_REGISTRATIE_PARAM)
  const rest = params.toString()
  const adres = window.location.pathname + (rest ? `?${rest}` : '') + window.location.hash
  window.history.replaceState(null, '', adres)
  meldAccountstap('geregistreerd')
}

// ── Aanzetten ────────────────────────────────────────────────────────────────

function start(): boolean {
  if (!magMeten()) return false
  if (gestart) return true
  gestart = true

  document.addEventListener('click', opKlik, { capture: true, passive: true })
  window.addEventListener('scroll', opScroll, { passive: true })
  window.addEventListener('error', opFout)
  window.addEventListener('unhandledrejection', opAfgewezenBelofte)
  // Een tabblad dat dichtgaat of naar de achtergrond schuift, krijgt geen
  // timer meer. `visibilitychange` is de enige die op iOS betrouwbaar afgaat.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') verstuur()
  })
  window.addEventListener('pagehide', verstuur)

  return true
}

/**
 * Een paginabezoek. Draait ook bij navigatie binnen de app, want dan wordt er
 * geen nieuwe pagina geladen.
 */
export function meldPagina(): void {
  if (!start()) return

  onthoudHerkomst()

  const pad = huidigPad()
  if (pad === null) return
  // Next.js laat `usePathname` ook lopen bij een enkele render zonder wissel.
  if (pad === laatstePad) return
  laatstePad = pad

  gehaaldeScroll = new Set()
  woede = legeWoedestaat()
  pakWachtendeKlik()

  noteer('pagina')
  kijkNaarInloggen()
  kijkNaarGoogleRegistratie()

  // Een 404 wordt door de server als pagina geserveerd, dus die zien we hier.
  if (document.querySelector('[data-meet-404]')) {
    noteer('fout', '404')
  }
  // Een korte pagina waar niets te scrollen valt, telt meteen als helemaal gezien.
  opScroll()
}

/**
 * Een geslaagde registratie of inlog in dit bezoek. Daarmee is de route naar
 * een account te volgen zonder dat we weten wie het is.
 */
export function meldAccountstap(soort: 'geregistreerd' | 'ingelogd'): void {
  if (!start()) return
  noteer(soort)
  // Niet wachten: na deze stap gaat de leerling bijna altijd naar een andere
  // pagina, en dan is het tabblad even weg.
  verstuur()
}
