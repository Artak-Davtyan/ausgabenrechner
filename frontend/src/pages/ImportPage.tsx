import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useCategories } from '@/api/categories'
import { type PreviewRow, useImportExpenses, usePreviewImport } from '@/api/import'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { decodeCsv } from '@/import/csv'
import { FilePicker } from '@/import/FilePicker'
import { ImportReview, type ReviewRow } from '@/import/ImportReview'
import { type ParsedStatement, parseStatement, SKIP_REASON_LABELS, type SkipReason } from '@/import/statement'
import { ApiError } from '@/lib/api'

interface Review {
  statement: ParsedStatement
  rows: ReviewRow[]
  alreadyImported: number
}

/** CSV-Import von Kontoauszügen: Datei wählen, prüfen, übernehmen */
export function ImportPage() {
  const categories = useCategories()
  const preview = usePreviewImport()
  const importExpenses = useImportExpenses()
  const navigate = useNavigate()
  const [review, setReview] = useState<Review | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(file: File) {
    setError(null)
    setReview(null)
    let statement: ParsedStatement
    try {
      statement = parseStatement(decodeCsv(await file.arrayBuffer()))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Die Datei konnte nicht gelesen werden.')
      return
    }
    if (statement.rows.length === 0) {
      setError(`In der Datei (${statement.source}) wurden keine Ausgaben gefunden.`)
      return
    }
    try {
      const result = await preview.mutateAsync(statement.rows)
      setReview(toReview(statement, result.rows))
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Die Vorschau konnte nicht geladen werden.')
    }
  }

  async function handleImport() {
    if (!review) return
    const rows = review.rows.filter((r) => r.selected)
    try {
      const result = await importExpenses.mutateAsync(
        rows.map((r) => ({
          key: r.key,
          date: r.date,
          amountCents: r.amountCents,
          description: r.description.trim() || r.payee,
          payee: r.payee,
          categoryId: r.categoryId!,
          note: r.note,
          viaPaypal: r.viaPaypal,
        })),
      )
      toast.success(
        result.imported === 1 ? '1 Ausgabe importiert' : `${result.imported} Ausgaben importiert`,
        result.skipped > 0 ? { description: `${result.skipped} waren schon vorhanden` } : undefined,
      )
      const newest = rows.reduce((max, r) => (r.date > max ? r.date : max), rows[0].date)
      navigate(`/ausgaben?monat=${newest.slice(0, 7)}`)
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Import fehlgeschlagen')
    }
  }

  const selected = review?.rows.filter((r) => r.selected) ?? []
  const missingCategory = selected.some((r) => r.categoryId === null)

  return (
    <>
      <PageHeader title="Import" description="Ausgaben aus einem Kontoauszug übernehmen" />

      {!review && (
        <div className="flex flex-col gap-6">
          <FilePicker onFile={handleFile} disabled={preview.isPending} />
          {preview.isPending && <p className="text-sm text-muted-foreground">Datei wird geprüft …</p>}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <section className="flex flex-col gap-3 text-sm text-muted-foreground">
            <h2 className="font-medium text-foreground">So bekommst du die Datei</h2>
            <p>
              <span className="font-medium text-foreground">Sparkasse:</span> Online-Banking → Umsätze → Export → „Excel
              (CSV-CAMT V2)“
            </p>
            <p>
              <span className="font-medium text-foreground">PayPal:</span> im Browser unter Aktivitäten bzw. Berichte →
              Aktivitätsdownload, Format CSV
            </p>
            <p>
              Die Datei wird nur in deinem Browser gelesen. Gespeichert werden nur die Ausgaben, die du übernimmst.
              Bereits importierte Buchungen werden erkannt und nicht doppelt angelegt.
            </p>
          </section>
        </div>
      )}

      {review && (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl bg-muted/60 px-4 py-3 text-sm">
            <p className="font-medium" data-testid="import-summary">
              {review.statement.source} · {review.rows.length === 1 ? '1 neue Ausgabe' : `${review.rows.length} neue Ausgaben`}
            </p>
            <SkippedInfo statement={review.statement} alreadyImported={review.alreadyImported} />
          </div>

          {review.rows.length === 0 ? (
            <p className="text-sm">Alle Ausgaben aus dieser Datei sind schon importiert.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Beschreibung und Kategorie gelten jeweils für alle Buchungen desselben Empfängers und werden für den
                nächsten Import gemerkt.
              </p>
              <ImportReview
                rows={review.rows}
                onChange={(rows) => setReview({ ...review, rows })}
                categories={categories.data ?? []}
              />
            </>
          )}

          <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] -mx-4 flex gap-2 border-t bg-background px-4 py-3 md:bottom-0">
            <Button variant="outline" onClick={() => setReview(null)}>
              Andere Datei
            </Button>
            {review.rows.length > 0 && (
              <Button
                className="flex-1"
                disabled={selected.length === 0 || missingCategory || importExpenses.isPending}
                onClick={handleImport}
              >
                {selected.length === 1 ? '1 Ausgabe importieren' : `${selected.length} Ausgaben importieren`}
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function toReview(statement: ParsedStatement, previewRows: PreviewRow[]): Review {
  const byKey = new Map(previewRows.map((p) => [p.key, p]))
  const rows: ReviewRow[] = []
  let alreadyImported = 0
  for (const candidate of statement.rows) {
    const preview = byKey.get(candidate.key)
    if (preview?.duplicate === 'IMPORTED') {
      alreadyImported++
      continue
    }
    rows.push({
      ...candidate,
      description: preview?.description ?? candidate.payee,
      categoryId: preview?.categoryId ?? null,
      selected: preview?.duplicate !== 'PAYPAL',
      match: preview?.match ?? null,
    })
  }
  return { statement, rows, alreadyImported }
}

function SkippedInfo({ statement, alreadyImported }: { statement: ParsedStatement; alreadyImported: number }) {
  const parts = (Object.keys(SKIP_REASON_LABELS) as SkipReason[])
    .filter((reason) => statement.skipped[reason])
    .map((reason) => `${SKIP_REASON_LABELS[reason]} (${statement.skipped[reason]})`)
  if (alreadyImported > 0) parts.unshift(`schon importiert (${alreadyImported})`)
  if (parts.length === 0) return null
  return <p className="mt-1 text-muted-foreground">Übersprungen: {parts.join(', ')}</p>
}
