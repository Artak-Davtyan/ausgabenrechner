import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, UNAUTHORIZED_EVENT } from '@/lib/api'
import { clearToken, getToken, setToken } from '@/lib/token'
import { AuthContext, type AuthContextValue } from './auth-context'
import type { Credentials, TokenResponse } from './types'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [isAuthenticated, setIsAuthenticated] = useState(() => getToken() !== null)

  const logout = useCallback(() => {
    clearToken()
    queryClient.clear()
    setIsAuthenticated(false)
  }, [queryClient])

  // Lehnt das Backend das Token ab, wird abgemeldet
  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout)
  }, [logout])

  const authenticate = useCallback(
    async (path: string, credentials: Credentials) => {
      const response = await api<TokenResponse>(path, { method: 'POST', body: credentials })
      queryClient.clear()
      setToken({ token: response.token, expiresAt: response.expiresAt })
      setIsAuthenticated(true)
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated,
      login: (credentials) => authenticate('/api/auth/login', credentials),
      register: (credentials) => authenticate('/api/auth/register', credentials),
      logout,
    }),
    [isAuthenticated, authenticate, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
