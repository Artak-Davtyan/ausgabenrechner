import { ChartPie, TrendingDown, TrendingUp } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { useMonthStats } from '@/api/stats'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { MonthSwitcher } from '@/expenses/MonthSwitcher'
import { currentMonth, formatMonth, formatMonthName, isValidMonth, shiftMonth } from '@/lib/dates'
import { formatCents, percentChange } from '@/lib/money'
import { cn } from '@/lib/utils'
import { CategoryDonut } from '@/stats/CategoryDonut'
import { CategoryShareList } from '@/stats/CategoryShareList'

/** Monatsansicht: wohin ist das Geld in diesem Monat gegangen? */
export function OverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const monthParam = searchParams.get('monat')
  const month = isValidMonth(monthParam) ? monthParam : currentMonth()
  const stats = useMonthStats(month)
  const data = stats.data

  return (
    <>
      <PageHeader title="Übersicht" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher month={month} onChange={(m) => setSearchParams({ monat: m }, { replace: true })} />
        <Link to={`/statistik?jahr=${month.slice(0, 4)}`} className="text-sm text-muted-foreground hover:text-foreground">
          Jahr {month.slice(0, 4)} ansehen →
        </Link>
      </div>

      {stats.isPending && <p className="text-sm text-muted-foreground">Wird geladen …</p>}
      {stats.isError && <p className="text-sm text-destructive">Auswertung konnte nicht geladen werden</p>}

      {data && data.totalCents === 0 && (
        <EmptyState icon={ChartPie} text={`Keine Ausgaben im ${formatMonth(month)}. Tippe auf + um eine hinzuzufügen.`} />
      )}

      {data && data.totalCents > 0 && (
        <div className={cn('flex flex-col gap-6', stats.isPlaceholderData && 'opacity-50')}>
          <section className="flex flex-col items-center gap-6 rounded-xl border p-6 sm:flex-row sm:gap-10">
            <CategoryDonut slices={data.categories} totalCents={data.totalCents} />
            <div className="flex flex-col items-center gap-3 text-center sm:items-start sm:text-left">
              <Comparison month={month} current={data.totalCents} previous={data.previousTotalCents} />
              <Link
                to={`/ausgaben?monat=${month}`}
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                Alle Ausgaben im {formatMonthName(month)}
              </Link>
            </div>
          </section>

          <section>
            <h2 className="mb-2 px-1 text-sm font-medium text-muted-foreground">Nach Kategorie</h2>
            <CategoryShareList
              totalCents={data.totalCents}
              items={data.categories.map((c) => ({
                ...c,
                detail: c.count === 1 ? '1 Ausgabe' : `${c.count} Ausgaben`,
                href: `/ausgaben?monat=${month}&kategorie=${c.categoryId}`,
              }))}
            />
          </section>
        </div>
      )}
    </>
  )
}

/** Vergleich mit dem Vormonat, z. B. "12 % mehr als im November" */
function Comparison({ month, current, previous }: { month: string; current: number; previous: number }) {
  const previousName = formatMonthName(shiftMonth(month, -1))
  const change = percentChange(current, previous)

  if (change === null) {
    return <p className="text-sm text-muted-foreground">Im {previousName} gab es keine Ausgaben.</p>
  }

  const more = change > 0
  const Icon = more ? TrendingUp : TrendingDown
  return (
    <div data-testid="comparison">
      <p
        className={cn(
          'flex items-center gap-2 font-medium',
          change === 0 ? 'text-foreground' : more ? 'text-red-600' : 'text-emerald-600',
        )}
      >
        {change !== 0 && <Icon className="size-5" aria-hidden />}
        {change === 0 ? `Genauso viel wie im ${previousName}` : `${Math.abs(change)} % ${more ? 'mehr' : 'weniger'} als im ${previousName}`}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {previousName}: {formatCents(previous)}
      </p>
    </div>
  )
}
