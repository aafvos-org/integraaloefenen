import { ComponentProps, ReactNode } from 'react'

import { Link } from '@/i18n/navigation'

/** Proefknop op een voorbeeldpagina, zowel boven als onder het antwoord (INT-950). */
export function ProefKnop({
  href,
  dataMeet,
  children,
}: {
  href: ComponentProps<typeof Link>['href']
  dataMeet: string
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      data-meet={dataMeet}
      className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 py-3 font-medium text-white shadow-sm hover:bg-accent/90"
    >
      {children}
    </Link>
  )
}
