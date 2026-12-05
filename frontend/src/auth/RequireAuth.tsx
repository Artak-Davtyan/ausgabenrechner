import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './auth-context'

/** Leitet nicht angemeldete Nutzer zur Login-Seite um. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
