import { House } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function OverviewPage() {
  return (
    <>
      <PageHeader title="Übersicht" />
      <EmptyState icon={House} text="Hier siehst du bald deine Ausgaben des Monats auf einen Blick." />
    </>
  )
}
