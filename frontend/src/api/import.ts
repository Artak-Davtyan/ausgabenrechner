import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ImportCandidate } from '@/import/statement'
import { api } from '@/lib/api'
import { STATS_KEY } from './stats'

export interface PreviewRow {
  key: string
  /** IMPORTED: schon importiert, PAYPAL: vermutlich dieselbe PayPal-Zahlung wie eine vorhandene Ausgabe */
  duplicate: 'IMPORTED' | 'PAYPAL' | null
  match: { expenseId: number; description: string; date: string } | null
  /** Beim letzten Import für diesen Empfänger verwendete Beschreibung */
  description: string | null
  categoryId: number | null
}

export interface ImportRow {
  key: string
  date: string
  amountCents: number
  description: string
  payee: string
  categoryId: number
  note: string | null
  viaPaypal: boolean
}

export function usePreviewImport() {
  return useMutation({
    mutationFn: (rows: ImportCandidate[]) =>
      api<{ rows: PreviewRow[] }>('/api/import/preview', {
        method: 'POST',
        body: { rows: rows.map(({ key, date, amountCents, payee, viaPaypal }) => ({ key, date, amountCents, payee, viaPaypal })) },
      }),
  })
}

export function useImportExpenses() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (rows: ImportRow[]) =>
      api<{ imported: number; skipped: number }>('/api/import', { method: 'POST', body: { rows } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] })
      void queryClient.invalidateQueries({ queryKey: STATS_KEY })
    },
  })
}
