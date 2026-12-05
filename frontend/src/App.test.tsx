import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '@/auth/AuthProvider'
import { createQueryClient } from '@/lib/query-client'
import { getToken, setToken } from '@/lib/token'
import { routes } from '@/routes'
import { jsonResponse, mockFetch } from '@/test/fetch-mock'

function renderApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return router
}

const expiresAt = () => new Date(Date.now() + 3_600_000).toISOString()

describe('App', () => {
  it('leitet ohne Anmeldung zur Login-Seite um', async () => {
    const router = renderApp('/ausgaben')

    expect(await screen.findByRole('button', { name: 'Anmelden' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
  })

  it('meldet an und zeigt danach die ursprünglich aufgerufene Seite', async () => {
    const fetch = mockFetch((path) =>
      path === '/api/auth/login' ? jsonResponse(200, { token: 'neu', tokenType: 'Bearer', expiresAt: expiresAt() }) : jsonResponse(404),
    )
    const user = userEvent.setup()
    const router = renderApp('/statistik')

    await user.type(await screen.findByLabelText('E-Mail'), 'anna@example.com')
    await user.type(screen.getByLabelText('Passwort'), 'geheim123')
    await user.click(screen.getByRole('button', { name: 'Anmelden' }))

    expect(await screen.findByRole('heading', { name: 'Statistik' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/statistik')
    expect(getToken()?.token).toBe('neu')
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({ email: 'anna@example.com', password: 'geheim123' })
  })

  it('zeigt eine Fehlermeldung bei falschem Passwort', async () => {
    mockFetch(() => jsonResponse(401, { status: 401, detail: 'E-Mail oder Passwort falsch' }))
    const user = userEvent.setup()
    renderApp('/login')

    await user.type(await screen.findByLabelText('E-Mail'), 'anna@example.com')
    await user.type(screen.getByLabelText('Passwort'), 'falsch123')
    await user.click(screen.getByRole('button', { name: 'Anmelden' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-Mail oder Passwort falsch')
    expect(getToken()).toBeNull()
  })

  it('zeigt Feldfehler bei der Registrierung', async () => {
    mockFetch(() =>
      jsonResponse(400, { status: 400, detail: 'Ungültige Eingabe', errors: { password: 'Passwort muss 8 bis 72 Zeichen lang sein' } }),
    )
    const user = userEvent.setup()
    renderApp('/login')

    await user.click(await screen.findByRole('button', { name: 'Konto erstellen' }))
    await user.type(screen.getByLabelText('E-Mail'), 'anna@example.com')
    await user.type(screen.getByLabelText('Passwort'), 'kurz')
    await user.click(screen.getByRole('button', { name: 'Konto erstellen' }))

    expect(await screen.findByText('Passwort muss 8 bis 72 Zeichen lang sein')).toBeInTheDocument()
  })

  it('zeigt angemeldet das Layout mit Navigation und meldet über die Einstellungen ab', async () => {
    setToken({ token: 'abc', expiresAt: expiresAt() })
    mockFetch((path) => (path === '/api/auth/me' ? jsonResponse(200, { id: 1, email: 'anna@example.com' }) : jsonResponse(404)))
    const user = userEvent.setup()
    const router = renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Übersicht' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    expect(nav).toHaveTextContent('Ausgaben')

    await user.click(screen.getAllByRole('link', { name: 'Einstellungen' })[0])
    expect(await screen.findByText('anna@example.com')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abmelden' }))
    expect(await screen.findByRole('button', { name: 'Anmelden' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/login')
    expect(getToken()).toBeNull()
  })

  it('meldet ab, wenn das Backend das Token ablehnt', async () => {
    setToken({ token: 'abgelaufen', expiresAt: expiresAt() })
    mockFetch(() => jsonResponse(401))
    renderApp('/einstellungen')

    expect(await screen.findByRole('button', { name: 'Anmelden' })).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })
})
