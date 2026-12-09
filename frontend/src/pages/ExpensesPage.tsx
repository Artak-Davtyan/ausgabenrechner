import { ReceiptText, Upload } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useCategories } from '@/api/categories'
import { useExpenses, type Expense } from '@/api/expenses'
import { CategoryBadge } from '@/categories/CategoryBadge'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { ExpenseDialog } from '@/expenses/ExpenseDialog'
import { MonthSwitcher } from '@/expenses/MonthSwitcher'
import { currentMonth, formatDay, isValidMonth } from '@/lib/dates'
import { formatCents } from '@/lib/money'
import { cn } from '@/lib/utils'

export function ExpensesPage() {
  // Filter stehen in der URL, damit sie Neuladen überstehen (?monat=2026-12&kategorie=3)
  const [searchParams, setSearchParams] = useSearchParams()
  const monthParam = searchParams.get('monat')
  const month = isValidMonth(monthParam) ? monthParam : currentMonth()
  const categoryParam = Number(searchParams.get('kategorie'))
  const categoryId = Number.isInteger(categoryParam) && categoryParam > 0 ? categoryParam : null

  const categories = useCategories()
  const expenses = useExpenses(month, categoryId)
  const [editing, setEditing] = useState<Expense | undefined>()

  function updateFilter(next: { monat?: string; kategorie?: number | null }) {
    const params = new URLSearchParams(searchParams)
    if (next.monat !== undefined) params.set('monat', next.monat)
    if (next.kategorie !== undefined) {
      if (next.kategorie === null) params.delete('kategorie')
      else params.set('kategorie', String(next.kategorie))
    }
    setSearchParams(params, { replace: true })
  }

  const total = expenses.data?.reduce((sum, e) => sum + e.amountCents, 0) ?? 0
  const groups = groupByDate(expenses.data ?? [])

  return (
    <>
      <PageHeader
        title="Ausgaben"
        action={
          <Button variant="outline" size="sm" asChild>
            <Link to="/import">
              <Upload />
              Importieren
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <MonthSwitcher month={month} onChange={(m) => updateFilter({ monat: m })} />
        <select
          aria-label="Kategorie filtern"
          value={categoryId ?? ''}
          onChange={(e) => updateFilter({ kategorie: e.target.value === '' ? null : Number(e.target.value) })}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <option value="">Alle Kategorien</option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-6 flex items-baseline justify-between rounded-xl bg-muted/60 px-4 py-3">
        <span className="text-sm text-muted-foreground">Summe</span>
        <span
          className={cn('text-2xl font-semibold tabular-nums', expenses.isPlaceholderData && 'opacity-50')}
          data-testid="month-total"
        >
          {formatCents(total)}
        </span>
      </div>

      {expenses.isPending && <p className="text-sm text-muted-foreground">Wird geladen …</p>}
      {expenses.isError && <p className="text-sm text-destructive">Ausgaben konnten nicht geladen werden</p>}
      {expenses.data?.length === 0 && (
        <EmptyState icon={ReceiptText} text="Keine Ausgaben in diesem Zeitraum. Tippe auf + um eine hinzuzufügen." />
      )}

      <div className={cn('flex flex-col gap-6', expenses.isPlaceholderData && 'opacity-50')}>
        {groups.map(([date, items]) => (
          <section key={date}>
            <h2 className="mb-2 flex justify-between px-1 text-sm font-medium text-muted-foreground">
              <span>{formatDay(date)}</span>
              <span className="tabular-nums">{formatCents(items.reduce((s, e) => s + e.amountCents, 0))}</span>
            </h2>
            <ul className="divide-y rounded-xl border">
              {items.map((expense) => (
                <li key={expense.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(expense)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/60"
                  >
                    <CategoryBadge color={expense.categoryColor} icon={expense.categoryIcon} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{expense.description}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {expense.categoryName}
                        {expense.note && ` · ${expense.note}`}
                      </span>
                    </span>
                    <span className="font-medium tabular-nums">{formatCents(expense.amountCents)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <ExpenseDialog
        open={editing !== undefined}
        onOpenChange={(open) => !open && setEditing(undefined)}
        expense={editing}
      />
    </>
  )
}

function groupByDate(expenses: Expense[]): [string, Expense[]][] {
  const groups = new Map<string, Expense[]>()
  for (const expense of expenses) {
    const list = groups.get(expense.date) ?? []
    list.push(expense)
    groups.set(expense.date, list)
  }
  return [...groups.entries()]
}
