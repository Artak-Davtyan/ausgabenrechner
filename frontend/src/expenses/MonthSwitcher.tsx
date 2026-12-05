import { PeriodSwitcher } from '@/components/PeriodSwitcher'
import { formatMonth, shiftMonth } from '@/lib/dates'

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return (
    <PeriodSwitcher
      label={formatMonth(month)}
      previousLabel="Vorheriger Monat"
      nextLabel="Nächster Monat"
      onPrevious={() => onChange(shiftMonth(month, -1))}
      onNext={() => onChange(shiftMonth(month, 1))}
    />
  )
}
