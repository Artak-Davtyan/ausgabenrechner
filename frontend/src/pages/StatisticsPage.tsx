import { ChartPie } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function StatisticsPage() {
  return (
    <>
      <PageHeader title="Statistik" />
      <EmptyState icon={ChartPie} text="Hier erscheinen bald Auswertungen nach Monat und Kategorie." />
    </>
  )
}
