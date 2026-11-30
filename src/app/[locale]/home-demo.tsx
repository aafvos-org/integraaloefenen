'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'

import { MathKeyboard } from '@/components/math-keyboard'
import { Math as TeX, RichMath } from '@/components/math'
import { useAntwoordInvoer } from '@/components/oefenkaart'
import { Badge, Button } from '@/components/ui'
import { Link } from '@/i18n/navigation'
import { padNaarAanmelden } from '@/lib/bron'
import { toLatexPreview } from '@/lib/practice/input'
import { STARTPAGINA_VRAGEN, startpaginaKlopt } from '@/lib/practice/startpagina-demo'
import type { DemoNiveau } from '@/lib/practice/startpagina-demo'

type State =
  | { phase: 'input'; error: string | null }
  | { phase: 'correct' }
  | { phase: 'wrong'; studentAnswer: string }

function DemoCard({
  difficulty,
  aanmelden,
  onSubmit,
}: {
  difficulty: DemoNiveau
  aanmelden: string
  onSubmit: () => void
}) {
  const t = useTranslations('HomeDemo')
  const q = STARTPAGINA_VRAGEN[difficulty]
  const [answer, setAnswer] = useState('')
  const [state, setState] = useState<State>({ phase: 'input', error: null })
  const { invoerRef: inputRef, voegIn } = useAntwoordInvoer(answer, setAnswer)
  // Deze klik komt pas ná een gemaakte proefsom: de registreerpagina toont
  // daarom een andere koptekst dan bij een kale aanmeldlink.
  const aanmeldLink = padNaarAanmelden(aanmelden, 'proberen')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!answer.trim() || state.phase !== 'input') return
    onSubmit()
    if (startpaginaKlopt(difficulty, answer)) {
      setState({ phase: 'correct' })
    } else {
      setState({ phase: 'wrong', studentAnswer: answer })
    }
  }

  function retry() {
    setAnswer('')
    setState({ phase: 'input', error: null })
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  /**
   * Een tik op de somtekst voelt klikbaar, maar er zat geen invoerveld onder.
   * Zet de cursor daarom meteen in het antwoordveld, behalve als de bezoeker
   * net tekst aan het selecteren is (lezen/kopiëren mag niet onderbroken
   * worden).
   */
  function focusAntwoord() {
    if (state.phase !== 'input') return
    if (window.getSelection()?.toString()) return
    inputRef.current?.focus()
  }

  const tone = q.difficulty === 1 ? 'accent' : q.difficulty === 2 ? 'warn' : 'danger'

  return (
    <div className="rounded-2xl border-2 border-accent/30 bg-surface p-6 shadow-sm">
      <div
        className={state.phase === 'input' ? 'cursor-text' : undefined}
        data-geen-dode-klik
        onClick={focusAntwoord}
      >
        <div className="mb-4 flex items-center gap-2">
          <Badge tone={tone}>
            {t(`difficulty${q.difficulty}` as 'difficulty1')}
          </Badge>
        </div>

        <div className="mb-6 font-serif text-2xl leading-snug text-text">
          <RichMath source={t(`${difficulty}Question` as 'easyQuestion')} />
        </div>
      </div>

      {state.phase === 'input' && (
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <div className="mb-2 flex min-h-8 items-center gap-2">
              <span className="text-xs uppercase tracking-wide text-text-muted">
                {t('preview')}
              </span>
              {answer.trim() ? (
                <span className="font-serif text-lg text-text">
                  <TeX tex={toLatexPreview(answer)} />
                </span>
              ) : (
                <span className="text-text-muted">—</span>
              )}
            </div>
            <input
              ref={inputRef}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={t('placeholder')}
              className="w-full rounded-lg border border-border bg-surface px-4 py-3 font-mono text-lg text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              inputMode="text"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <MathKeyboard onInsert={voegIn} />
          </label>

          <div className="flex items-center gap-3">
            <Button type="submit" data-meet="proefsom-nakijken" disabled={!answer.trim()}>
              {t('submit')}
            </Button>
            <span className="text-xs text-text-muted">{t('hint')}</span>
          </div>
        </form>
      )}

      {state.phase === 'correct' && (
        <div className="rounded-xl border border-accent/30 bg-accent-light p-4">
          <p className="font-serif text-xl text-accent">{t('correctTitle')}</p>
          <p className="mt-1 text-sm text-accent">{t('correctBody')}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={aanmeldLink}
              data-meet="proefsom-goed-registreren"
              className="rounded-lg bg-accent px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-accent/90"
            >
              {t('correctCta')}
            </Link>
            <button
              type="button"
              data-meet="proefsom-nog-een"
              onClick={retry}
              className="rounded-lg border border-accent/40 bg-white/70 px-4 py-2 text-sm font-medium text-accent transition hover:bg-white"
            >
              {t('tryAnother')}
            </button>
          </div>
        </div>
      )}

      {state.phase === 'wrong' && (
        <div className="rounded-xl border border-accent-2/40 bg-accent-2-light p-4">
          <p className="font-serif text-xl text-accent-2">{t('wrongTitle')}</p>
          <div className="mt-2 flex flex-col gap-1 text-sm text-accent-2">
            <span>
              {t('studentAnswer')}:{' '}
              <span className="font-serif">
                <TeX tex={toLatexPreview(state.studentAnswer)} />
              </span>
            </span>
            <span>
              {t('correctAnswer')}:{' '}
              <span className="font-serif">
                <TeX tex={q.correctLatex} />
              </span>
            </span>
          </div>

          <div className="mt-4 rounded-lg border border-border bg-white/90">
            <div className="px-4 py-3">
              <p className="text-sm font-semibold text-text">{t('stepsTitle')}</p>
            </div>
            <ol className="list-none space-y-1 border-t border-border px-3 py-3 text-sm text-text">
              {[1, 2, 3].map((n) => (
                <li key={n} className="flex items-start gap-3 px-3 py-2 leading-relaxed">
                  <span className="min-w-[1.25rem] shrink-0 font-semibold tabular-nums text-accent">
                    {n}.
                  </span>
                  <span>
                    <RichMath source={t(`${difficulty}Step${n}` as 'easyStep1')} />
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link
              href={aanmeldLink}
              data-meet="proefsom-fout-registreren"
              className="rounded-lg bg-accent px-5 py-2.5 font-medium text-white shadow-sm transition hover:bg-accent/90"
            >
              {t('wrongCta')}
            </Link>
            <button
              type="button"
              data-meet="proefsom-opnieuw"
              onClick={retry}
              className="rounded-lg border border-accent-2/40 bg-white/70 px-4 py-2 text-sm font-medium text-accent-2 transition hover:bg-white"
            >
              {t('tryAgain')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function HomeDemo({ aanmelden }: { aanmelden: string }) {
  const t = useTranslations('HomeDemo')
  const [active, setActive] = useState<DemoNiveau>('easy')
  /**
   * De niveaukeuze verschijnt pas na de eerste nagekeken poging (INT-865,
   * zoals afgeleideoefenen AFG-588): zo ziet een nieuwe bezoeker meteen de
   * eerste opgave, zonder keuze vooraf.
   */
  const [heeftGeprobeerd, setHeeftGeprobeerd] = useState(false)

  const tabs: { id: DemoNiveau; label: string }[] = [
    { id: 'easy', label: t('tabEasy') },
    { id: 'medium', label: t('tabMedium') },
    { id: 'hard', label: t('tabHard') },
  ]

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center">
        <span className="text-xs font-medium uppercase tracking-wider text-accent">
          {t('eyebrow')}
        </span>
        <span className="text-xs text-text-muted">·</span>
        <span className="text-xs text-text-muted">{t('subEyebrow')}</span>
      </div>

      {heeftGeprobeerd && (
        <div className="mb-3">
          <p className="mb-1 text-center text-xs text-text-muted">{t('anderNiveau')}</p>
          <div className="flex gap-1 rounded-xl border border-border bg-surface p-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-meet={`proefsom-niveau-${tab.id}`}
                onClick={() => setActive(tab.id)}
                className={`flex min-h-11 flex-1 items-center justify-center rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                  active === tab.id
                    ? 'border-accent bg-accent text-white shadow-sm'
                    : 'border-border text-text-muted hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <DemoCard
        key={active}
        difficulty={active}
        aanmelden={aanmelden}
        onSubmit={() => setHeeftGeprobeerd(true)}
      />
    </section>
  )
}
