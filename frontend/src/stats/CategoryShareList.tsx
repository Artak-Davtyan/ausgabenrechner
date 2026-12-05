import { Link } from 'react-router'
import { CategoryBadge } from '@/categories/CategoryBadge'
import { formatCents, percentShare } from '@/lib/money'

export interface ShareItem {
  categoryId: number
  name: string
  color: string
  icon: string
  totalCents: number
  /** Zusatzinfo unter dem Namen, z. B. "3 Ausgaben" */
  detail?: string
  /** Ziel beim Antippen, z. B. die gefilterte Ausgabenliste */
  href?: string
}

/** Kategorien mit Betrag und Anteil an der Gesamtsumme, als Balken dargestellt */
export function CategoryShareList({ items, totalCents }: { items: ShareItem[]; totalCents: number }) {
  return (
    <ul className="divide-y rounded-xl border" aria-label="Nach Kategorie">
      {items.map((item) => {
        const share = percentShare(item.totalCents, totalCents)
        const content = (
          <>
            <CategoryBadge color={item.color} icon={item.icon} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate font-medium">{item.name}</span>
                <span className="font-medium tabular-nums">{formatCents(item.totalCents)}</span>
              </span>
              <span className="mt-0.5 flex justify-between gap-3 text-sm text-muted-foreground">
                <span className="truncate">{item.detail}</span>
                <span className="tabular-nums">{share} %</span>
              </span>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${Math.max(share, 1)}%`, backgroundColor: item.color }}
                />
              </span>
            </span>
          </>
        )
        const className = 'flex w-full items-center gap-3 px-4 py-3'
        return (
          <li key={item.categoryId}>
            {item.href ? (
              <Link to={item.href} className={`${className} transition-colors hover:bg-accent/60`}>
                {content}
              </Link>
            ) : (
              <div className={className}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
