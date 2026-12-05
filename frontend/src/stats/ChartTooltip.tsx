import type { TooltipContentProps } from 'recharts'
import { formatCents } from '@/lib/money'

/** Tooltip für die Jahresdiagramme: Beträge pro Kategorie, größte zuerst */
export function ChartTooltip({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null
  const items = payload
    .filter((item) => typeof item.value === 'number' && item.value > 0)
    .sort((a, b) => Number(b.value) - Number(a.value))
  const title = (payload[0].payload as { title: string }).title
  const total = items.reduce((sum, item) => sum + Number(item.value), 0)

  return (
    <div className="min-w-44 rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
      <p className="mb-1 font-medium">{title}</p>
      {items.length === 0 && <p className="text-muted-foreground">Keine Ausgaben</p>}
      {items.map((item) => (
        <p key={String(item.dataKey)} className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
          <span className="flex-1 truncate">{item.name}</span>
          <span className="tabular-nums">{formatCents(Number(item.value))}</span>
        </p>
      ))}
      {items.length > 1 && (
        <p className="mt-1 flex justify-between border-t pt-1 font-medium">
          <span>Gesamt</span>
          <span className="tabular-nums">{formatCents(total)}</span>
        </p>
      )}
    </div>
  )
}
