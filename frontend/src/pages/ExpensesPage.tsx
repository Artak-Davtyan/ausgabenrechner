import { ReceiptText } from 'lucide-react'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'

export function ExpensesPage() {
  return (
    <>
      <PageHeader title="Ausgaben" />
      <EmptyState icon={ReceiptText} text="Hier kannst du bald Ausgaben erfassen und bearbeiten." />
    </>
  )
}
