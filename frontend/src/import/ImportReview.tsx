import { useMemo, useState } from 'react'
import type { Category } from '@/api/categories'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatDay, formatShortDate } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import { cn } from '@/lib/utils'
import type { ImportCandidate } from './statement'

export interface ReviewRow extends ImportCandidate {
  description: string
  categoryId: number | null
  selected: boolean
  /** Vermutlich dieselbe Zahlung wie diese vorhandene Ausgabe (PayPal über Bank und PayPal) */
  match: { description: string; date: string } | null
}

const selectClass =
  'h-8 min-w-0 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive'

/**
 * Vorschau vor dem Import: Beschreibung und Kategorie anpassen, Zeilen abwählen.
 * Änderungen gelten für alle Buchungen desselben Empfängers.
 */
export function ImportReview({
  rows,
  onChange,
  categories,
}: {
  rows: ReviewRow[]
  onChange: (rows: ReviewRow[]) => void
  categories: Category[]
}) {
  const [onlyMissing, setOnlyMissing] = useState(false)
  const selected = rows.filter((r) => r.selected)
  const missing = selected.filter((r) => r.categoryId === null).length
  const visible = useMemo(
    () => (onlyMissing ? rows.filter((r) => r.selected && r.categoryId === null) : rows),
    [rows, onlyMissing],
  )

  const samePayee = (a: ReviewRow, b: ReviewRow) => a.payee.toLowerCase() === b.payee.toLowerCase()
  const update = (row: ReviewRow, change: Partial<ReviewRow>, forPayee: boolean) =>
    onChange(rows.map((r) => (r.key === row.key || (forPayee && samePayee(r, row)) ? { ...r, ...change } : r)))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          {selected.length} von {rows.length} ausgewählt · {formatCents(selected.reduce((s, r) => s + r.amountCents, 0))}
        </span>
        <span className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => onChange(rows.map((r) => ({ ...r, selected: true })))}>
            Alle auswählen
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onChange(rows.map((r) => ({ ...r, selected: false })))}>
            Alle abwählen
          </Button>
        </span>
      </div>

      {(missing > 0 || onlyMissing) && (
        <div className="flex flex-col gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <p className="font-medium">
            {missing === 1 ? 'Noch 1 Ausgabe ohne Kategorie' : `Noch ${missing} Ausgaben ohne Kategorie`}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
              nur diese anzeigen
            </label>
            {missing > 0 && (
              <select
                aria-label="Allen ohne Kategorie zuweisen"
                value=""
                onChange={(e) => {
                  const categoryId = Number(e.target.value)
                  onChange(rows.map((r) => (r.selected && r.categoryId === null ? { ...r, categoryId } : r)))
                }}
                className={cn(selectClass, 'bg-background text-foreground')}
              >
                <option value="">Allen zuweisen …</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      <ul className="divide-y rounded-xl border" aria-label="Gefundene Ausgaben">
        {visible.map((row) => (
          <li key={row.key} className={cn('flex gap-3 px-3 py-3', !row.selected && 'bg-muted/40')}>
            <input
              type="checkbox"
              className="mt-2 size-4 shrink-0"
              checked={row.selected}
              aria-label={`${row.description} vom ${formatShortDate(row.date)} übernehmen`}
              onChange={(e) => update(row, { selected: e.target.checked }, false)}
            />
            <div className={cn('flex min-w-0 flex-1 flex-col gap-2', !row.selected && 'opacity-60')}>
              <div className="flex items-center gap-2">
                <Input
                  aria-label="Beschreibung"
                  value={row.description}
                  maxLength={100}
                  className="h-8"
                  onChange={(e) => update(row, { description: e.target.value }, true)}
                />
                <span className="shrink-0 font-medium tabular-nums">{formatCents(row.amountCents)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span>{formatDay(row.date)}</span>
                {row.note && <span className="truncate">· {row.note}</span>}
                <select
                  aria-label="Kategorie"
                  value={row.categoryId ?? ''}
                  aria-invalid={row.selected && row.categoryId === null}
                  onChange={(e) => update(row, { categoryId: e.target.value === '' ? null : Number(e.target.value) }, true)}
                  className={cn(selectClass, 'ml-auto text-foreground')}
                >
                  <option value="">Kategorie wählen</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              {row.match && (
                <p className="text-xs text-amber-700">
                  Vermutlich dieselbe PayPal-Zahlung wie „{row.match.description}“ vom {formatShortDate(row.match.date)}, deshalb
                  nicht ausgewählt.
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
