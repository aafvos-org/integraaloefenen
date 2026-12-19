'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { useTranslations } from 'next-intl'

import { DeelKnop } from '@/components/deel-knop'
import { GoogleKnop } from '@/components/google-knop'
import { MathKeyboard } from '@/components/math-keyboard'
import { Math as TeX, RichMath } from '@/components/math'
import { GoedAntwoord, OpgaveTekst, useAntwoordInvoer } from '@/components/oefenkaart'
import { Button } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { bronUitTabblad, padNaarAanmelden } from '@/lib/bron'
import { googleLoginAan } from '@/lib/google-login'
import { toLatexPreview } from '@/lib/practice/input'
import { antwoordPrefix, opdrachtSleutel } from '@/lib/practice/opdracht'
import { onthoudProbeerHoofdstuk } from '@/lib/practice/proberen-hoofdstuk'

import { nakijkProefopgave } from './actions'

type Som = {
  volgnummer: number
  latex: string
  leesbaar: string
}

type Fase =
  | { soort: 'invoer'; melding: string | null }
  | { soort: 'goed' }
  | { soort: 'fout'; stappen: string[]; antwoordLatex: string; getoond: boolean }
  | { soort: 'klaar' }

export function ProberenClient({
  hoofdstuk,
  sommen,
}: {
  hoofdstuk: string
  sommen: Som[]
}) {
  const t = useTranslations('PracticeCard')
  const [index, setIndex] = useState(0)
  const [antwoord, setAntwoord] = useState('')
  const [fase, setFase] = useState<Fase>({ soort: 'invoer', melding: null })
  const [bezig, setBezig] = useState(false)
  const [toonBewaarBalk, setToonBewaarBalk] = useState(false)
  const [bewaarBalkWeg, setBewaarBalkWeg] = useState(false)
  const { invoerRef: invoer, voegIn } = useAntwoordInvoer(antwoord, setAntwoord)
  const terugkoppeling = useRef<HTMLDivElement | null>(null)

  // Onthoud dit hoofdstuk in het tabblad (INT-1036): wie hierna registreert
  // en inlogt, komt zo terug in dit hoofdstuk in plaats van op /dashboard.
  useEffect(() => {
    onthoudProbeerHoofdstuk(hoofdstuk)
  }, [hoofdstuk])

  const som = sommen[index]
  const laatste = index >= sommen.length - 1
  // Bron die het tabblad onthield (`scriptDatBronOnthoudt` in de root-layout),
  // bijvoorbeeld `inloggen` via de link op /nl/inloggen (INT-767). Op de
  // server is die er niet; `proberen` is de terugval voor wie rechtstreeks
  // vanaf de homepage start.
  const bron = useSyncExternalStore(
    () => () => {},
    () => bronUitTabblad() ?? 'proberen',
    () => 'proberen' as const,
  )
  const aanmelden = padNaarAanmelden('/registreren', bron)
  const googleAan = googleLoginAan()

  function verder() {
    if (laatste) {
      setFase({ soort: 'klaar' })
      return
    }
    setIndex(index + 1)
    setAntwoord('')
    setFase({ soort: 'invoer', melding: null })
    requestAnimationFrame(() => invoer.current?.focus())
  }

  function opnieuw() {
    setAntwoord('')
    setFase({ soort: 'invoer', melding: null })
    requestAnimationFrame(() => invoer.current?.focus())
  }

  /**
   * Een tik op de opgavetekst of de formule voelt klikbaar, maar er zat geen
   * invoerveld onder. Zet de cursor daarom meteen in het antwoordveld,
   * behalve als de bezoeker net tekst aan het selecteren is.
   */
  function focusAntwoord() {
    if (fase.soort !== 'invoer') return
    if (window.getSelection()?.toString()) return
    invoer.current?.focus()
  }

  function toonStappen() {
    if (fase.soort !== 'fout') return
    setFase({ ...fase, getoond: true })
    requestAnimationFrame(() =>
      terugkoppeling.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }),
    )
  }

  async function verstuur(e: FormEvent) {
    e.preventDefault()
    if (bezig || fase.soort !== 'invoer' || !antwoord.trim() || !som) return
    setBezig(true)
    try {
      const uitslag = await nakijkProefopgave(hoofdstuk, som.volgnummer, antwoord)
      if (uitslag.soort === 'goed') {
        setFase({ soort: 'goed' })
        setToonBewaarBalk(true)
      }
      else if (uitslag.soort === 'fout') {
        setFase({
          soort: 'fout',
          stappen: uitslag.stappen,
          antwoordLatex: uitslag.antwoordLatex,
          getoond: false,
        })
      } else if (uitslag.soort === 'leeg') {
        setFase({ soort: 'invoer', melding: 'Vul eerst een antwoord in.' })
      } else {
        setFase({ soort: 'invoer', melding: 'Deze som is niet gevonden.' })
      }
    } catch {
      setFase({ soort: 'invoer', melding: 'Er ging iets mis. Probeer het nog eens.' })
    } finally {
      setBezig(false)
    }
  }

  if (fase.soort === 'klaar') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="rounded-2xl border border-accent/30 bg-accent-light p-5 sm:p-6">
          <h1 className="font-serif text-2xl text-text">
            Goed bezig! Maak een gratis account om je voortgang te bewaren en verder te
            oefenen
          </h1>
          <p className="mt-3 text-sm text-text">
            Het account is gratis, en dat blijft zo. Geen abonnement en geen betaalgegevens.
          </p>
          <p className="mt-2 text-sm text-text">
            Je klasgenoot kan dezelfde drie sommen maken zonder account.
          </p>
          <div className="mt-5 space-y-3">
            {googleAan && (
              <GoogleKnop volgende="/nl/oefenen" dataMeet="proberen-klaar-google" bron={bron} />
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={aanmelden}
                data-meet="proberen-klaar-registreren"
                className={
                  googleAan
                    ? 'inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-2'
                    : 'inline-flex min-h-11 items-center rounded-md bg-accent px-5 text-sm font-medium text-white'
                }
              >
                {googleAan ? 'Liever met e-mail?' : 'Maak een gratis account'}
              </Link>
              <DeelKnop />
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (!som) return null

  const opdracht = opdrachtSleutel(som.latex)
  const prefix = antwoordPrefix(som.latex)

  const bewaarBalkZichtbaar = toonBewaarBalk && !bewaarBalkWeg

  return (
    <main className={`mx-auto max-w-2xl px-4 py-4 ${bewaarBalkZichtbaar ? 'pb-28' : ''}`}>
      <h1 className="font-serif text-xl text-text">
        Som {index + 1} van {sommen.length}
      </h1>
      <div className="mt-2 min-w-0 overflow-x-auto rounded-2xl border border-border bg-surface p-3 sm:p-6">
        <div
          className={fase.soort === 'invoer' ? 'cursor-text' : undefined}
          data-geen-dode-klik
          onClick={focusAntwoord}
        >
          {opdracht && <p className="mb-1 text-sm font-medium text-text-muted">{t(opdracht)}</p>}
          <div className="font-serif text-xl leading-snug text-text">
            <OpgaveTekst latexBody={som.latex} />
          </div>
        </div>
        <p className="sr-only">{som.leesbaar}</p>

        {fase.soort === 'invoer' && (
          <div className="mt-2 font-serif text-2xl text-accent">
            <TeX tex={`${prefix} ${antwoord.trim() ? toLatexPreview(antwoord) : '\\ldots'}`} displayMode />
          </div>
        )}

        {fase.soort === 'fout' && fase.getoond && (
          <p className="mt-4 overflow-x-auto text-sm text-text" data-geen-dode-klik>
            <span className="font-medium">Juiste antwoord: </span>
            <GoedAntwoord antwoord={fase.antwoordLatex} latexAntwoord={null} />
          </p>
        )}

        {fase.soort === 'invoer' && (
          <form onSubmit={verstuur} className="mt-3 space-y-2">
            <label htmlFor="proef-antwoord" className="block text-sm font-medium text-text">
              Jouw antwoord
            </label>
            <input
              id="proef-antwoord"
              ref={invoer}
              value={antwoord}
              onChange={(e) => setAntwoord(e.target.value)}
              placeholder={t('placeholder')}
              autoFocus
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              disabled={bezig}
              className="w-full rounded-lg border border-border bg-surface px-4 py-3 font-mono text-lg text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
            <MathKeyboard onInsert={voegIn} disabled={bezig} />
            {fase.melding && (
              <p role="alert" className="text-sm text-accent-2">
                {fase.melding}
              </p>
            )}
            <Button type="submit" data-meet="proberen-nakijken" disabled={bezig || !antwoord.trim()}>
              {bezig ? t('checking') : t('submit')}
            </Button>
          </form>
        )}

        {fase.soort === 'goed' && (
          <div
            className="mt-4 cursor-pointer rounded-xl border border-accent/30 bg-accent-light p-4"
            data-geen-dode-klik
            onClick={verder}
          >
            <p className="font-serif text-xl text-accent">{t('correct')}</p>
            {/* Geen eigen onClick: een tik erop bubbelt naar het vlak hierboven,
               dat `verder` al aanroept. Nog een keer zou een som overslaan. */}
            <Button className="mt-4" data-meet="proberen-volgende">
              {laatste ? t('done') : t('nextQuestion')}
            </Button>
          </div>
        )}

        {fase.soort === 'fout' && (
          <div ref={terugkoppeling} className="mt-4 space-y-4">
            {!fase.getoond ? (
              <div className="flex flex-wrap gap-2">
                <Button data-meet="proberen-opnieuw" onClick={opnieuw}>{t('retryButton')}</Button>
                <Button variant="secondary" data-meet="proberen-toon-uitwerking" onClick={toonStappen}>
                  {t('showAnswer')}
                </Button>
              </div>
            ) : (
              <>
                <div className="rounded-lg border border-border bg-white/90" data-geen-dode-klik>
                  <p className="px-4 py-3 text-sm font-semibold text-text">{t('stepsTitle')}</p>
                  <ol className="space-y-1 border-t border-border px-3 py-3 text-sm text-text">
                    {fase.stappen.map((stap, i) => (
                      <li key={i} className="flex items-start gap-3 px-3 py-2 leading-relaxed">
                        <span className="min-w-[1.25rem] shrink-0 font-semibold tabular-nums text-accent">
                          {i + 1}.
                        </span>
                        <span>
                          <RichMath source={stap} />
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button data-meet="proberen-volgende-na-uitwerking" onClick={verder}>
                    {laatste ? t('done') : t('nextQuestion')}
                  </Button>
                  <Button variant="secondary" data-meet="proberen-opnieuw-na-uitwerking" onClick={opnieuw}>
                    {t('retryButton')}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {bewaarBalkZichtbaar && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-accent/30 bg-accent-light px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text">
              <span className="font-medium">Goed gedaan!</span> Wil je dit bewaren? Gratis
              account, en dat blijft zo.
            </p>
            <div className="flex items-center gap-2">
              {googleAan ? (
                <>
                  <div className="w-44 shrink-0 sm:w-52">
                    <GoogleKnop
                      volgende="/nl/oefenen"
                      dataMeet="proberen-bewaar-balk-google"
                      bron={bron}
                    />
                  </div>
                  <Link
                    href={aanmelden}
                    data-meet="proberen-bewaar-balk-registreren"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-2"
                  >
                    Liever met e-mail?
                  </Link>
                </>
              ) : (
                <Link
                  href={aanmelden}
                  data-meet="proberen-bewaar-balk-registreren"
                  className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-white"
                >
                  Gratis account maken
                </Link>
              )}
              <button
                type="button"
                onClick={() => setBewaarBalkWeg(true)}
                aria-label="Melding sluiten"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-muted hover:bg-surface-2 hover:text-text"
              >
                <span aria-hidden>×</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
