import { ChartColumn } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useYearStats } from '@/api/stats'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { PeriodSwitcher } from '@/components/PeriodSwitcher'
import { currentMonth, isValidYear } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import { cn } from '@/lib/utils'
import { CategoryShareList } from '@/stats/CategoryShareList'
import { CategoryLineChart, MonthlyBarChart } from '@/stats/YearCharts'

/** Jahresansicht: Ausgaben pro Monat und Verlauf je Kategorie */
export function StatisticsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [thisYear, thisMonth] = currentMonth().split('-').map(Number)
  const yearParam = searchParams.get('jahr')
  const year = isValidYear(yearParam) ? Number(yearParam) : thisYear
  const stats = useYearStats(year)
  const data = stats.data

  // Bisher vergangene Monate des Jahres: für den Durchschnitt und damit Linien nicht in die Zukunft reichen
  const monthCount = year < thisYear ? 12 : year === thisYear ? thisMonth : 0
  const setYear = (y: number) => setSearchParams({ jahr: String(y) }, { replace: true })

  return (
    <>
      <PageHeader title="Statistik" />

      <div className="mb-4 flex justify-center sm:justify-start">
        <PeriodSwitcher
          label={String(year)}
          previousLabel="Vorheriges Jahr"
          nextLabel="Nächstes Jahr"
          onPrevious={() => setYear(year - 1)}
          onNext={() => setYear(year + 1)}
        />
      </div>

      {stats.isPending && <p className="text-sm text-muted-foreground">Wird geladen …</p>}
      {stats.isError && <p className="text-sm text-destructive">Auswertung konnte nicht geladen werden</p>}

      {data && data.totalCents === 0 && <EmptyState icon={ChartColumn} text={`Keine Ausgaben im Jahr ${year}.`} />}

      {data && data.totalCents > 0 && (
        <div className={cn('flex flex-col gap-6', stats.isPlaceholderData && 'opacity-50')}>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-muted/60 px-4 py-3">
              <p className="text-sm text-muted-foreground">Summe {year}</p>
              <p className="text-2xl font-semibold tabular-nums" data-testid="year-total">
                {formatCents(data.totalCents)}
              </p>
            </div>
            {monthCount > 0 && (
              <div className="rounded-xl bg-muted/60 px-4 py-3">
                <p className="text-sm text-muted-foreground">Ø pro Monat</p>
                <p className="text-2xl font-semibold tabular-nums" data-testid="year-average">
                  {formatCents(Math.round(data.totalCents / monthCount))}
                </p>
              </div>
            )}
          </div>

          <section className="rounded-xl border p-4">
            <h2 className="mb-1 font-medium">Pro Monat</h2>
            <p className="mb-3 text-sm text-muted-foreground">Antippen öffnet den Monat in der Übersicht.</p>
            <MonthlyBarChart stats={data} />
          </section>

          <section className="rounded-xl border p-4">
            <h2 className="mb-3 font-medium">Verlauf pro Kategorie</h2>
            <CategoryLineChart stats={data} monthCount={monthCount} />
          </section>

          <section>
            <h2 className="mb-2 px-1 text-sm font-medium text-muted-foreground">Nach Kategorie</h2>
            <CategoryShareList
              totalCents={data.totalCents}
              items={data.categories.map((c) => ({
                ...c,
                detail: monthCount > 0 ? `Ø ${formatCents(Math.round(c.totalCents / monthCount))} pro Monat` : undefined,
              }))}
            />
          </section>
        </div>
      )}
    </>
  )
}
