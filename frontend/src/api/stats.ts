import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

interface CategoryInfo {
  categoryId: number
  name: string
  color: string
  icon: string
  totalCents: number
}

export interface MonthStats {
  /** "YYYY-MM" */
  month: string
  totalCents: number
  previousTotalCents: number
  /** Größte Summe zuerst */
  categories: (CategoryInfo & { count: number; previousTotalCents: number })[]
}

export interface YearStats {
  year: number
  totalCents: number
  /** Index 0 = Januar, immer 12 Einträge */
  monthlyTotalCents: number[]
  /** Größte Summe zuerst */
  categories: (CategoryInfo & { monthlyCents: number[] })[]
}

/** Alle Auswertungen hängen von den Ausgaben ab und werden mit ihnen neu geladen. */
export const STATS_KEY = ['stats']

export function useMonthStats(month: string) {
  return useQuery({
    queryKey: [...STATS_KEY, 'month', month],
    queryFn: () => api<MonthStats>(`/api/stats/month?month=${month}`),
    placeholderData: keepPreviousData,
  })
}

export function useYearStats(year: number) {
  return useQuery({
    queryKey: [...STATS_KEY, 'year', year],
    queryFn: () => api<YearStats>(`/api/stats/year?year=${year}`),
    placeholderData: keepPreviousData,
  })
}
