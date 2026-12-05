import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Me } from './types'

/** Der angemeldete Nutzer */
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api<Me>('/api/auth/me'),
    staleTime: Infinity,
  })
}
