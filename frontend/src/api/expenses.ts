import { keepPreviousData, type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { STATS_KEY } from './stats'

export interface Expense {
  id: number
  amountCents: number
  /** Wofür bzw. wo, z. B. "Rewe" oder "Netflix" */
  description: string
  categoryId: number
  categoryName: string
  categoryColor: string
  categoryIcon: string
  /** "YYYY-MM-DD" */
  date: string
  note: string | null
}

export interface ExpenseInput {
  amountCents: number
  description: string
  categoryId: number
  date: string
  note: string | null
}

export function useExpenses(month: string, categoryId: number | null) {
  return useQuery({
    queryKey: ['expenses', month, categoryId],
    queryFn: () => {
      const params = new URLSearchParams({ month })
      if (categoryId !== null) params.set('categoryId', String(categoryId))
      return api<Expense[]>(`/api/expenses?${params}`)
    },
    // Beim Wechsel von Monat oder Kategorie die bisherige Liste zeigen, bis die neue geladen ist
    placeholderData: keepPreviousData,
  })
}

export function useSaveExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ExpenseInput }) =>
      id === undefined
        ? api<Expense>('/api/expenses', { method: 'POST', body: input })
        : api<Expense>(`/api/expenses/${id}`, { method: 'PUT', body: input }),
    onSuccess: () => invalidateExpenses(queryClient),
  })
}

export function useDeleteExpense() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/api/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateExpenses(queryClient),
  })
}

/** Löscht alle Ausgaben des angemeldeten Nutzers, liefert die Anzahl */
export function useDeleteAllExpenses() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api<{ deleted: number }>('/api/expenses', { method: 'DELETE' }),
    onSuccess: () => invalidateExpenses(queryClient),
  })
}

function invalidateExpenses(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ['expenses'] })
  void queryClient.invalidateQueries({ queryKey: STATS_KEY })
}
