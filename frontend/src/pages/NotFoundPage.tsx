import { Link } from 'react-router'
import { PageHeader } from '@/components/PageHeader'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Seite nicht gefunden" />
      <Link to="/" className="text-sm underline underline-offset-4">
        Zur Übersicht
      </Link>
    </>
  )
}
