import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Pfeile zum Blättern zwischen Monaten oder Jahren */
export function PeriodSwitcher({
  label,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
}: {
  label: string
  previousLabel: string
  nextLabel: string
  onPrevious: () => void
  onNext: () => void
}) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label={previousLabel} onClick={onPrevious}>
        <ChevronLeft />
      </Button>
      <span className="min-w-36 text-center font-medium" aria-live="polite">
        {label}
      </span>
      <Button variant="ghost" size="icon" aria-label={nextLabel} onClick={onNext}>
        <ChevronRight />
      </Button>
    </div>
  )
}
