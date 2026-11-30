type HomepageStripRegelProps = {
  titel: string
  id?: string
  hidden?: boolean
}

/**
 * Eén korte regel boven de proefsom (ChatGPT, Google, klas, YouTube,
 * vakantie). Sinds INT-830 hebben deze strips geen eigen knop meer, alleen
 * nog deze tekst; `id` en `hidden` zijn er voor `VakantieBalk`, die de regel
 * zelf met een script zichtbaar maakt.
 */
export function HomepageStripRegel({ titel, id, hidden }: HomepageStripRegelProps) {
  return (
    <p id={id} hidden={hidden} className="mb-3 text-center text-sm font-medium text-accent">
      {titel}
    </p>
  )
}
