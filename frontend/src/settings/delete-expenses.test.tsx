import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { fakeBackend } from '@/test/fake-backend'
import { renderApp } from '@/test/render-app'

describe('Alle Ausgaben löschen', () => {
  it('löscht erst nach Eintippen von LÖSCHEN', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 500, categoryId: 1, date: '2026-11-01', description: 'Rewe' })
    backend.addExpense({ amountCents: 900, categoryId: 2, date: '2026-12-01', description: 'Strom' })
    const user = userEvent.setup()
    renderApp('/einstellungen')

    await user.click(await screen.findByRole('button', { name: 'Alle Ausgaben löschen' }))
    const dialog = await screen.findByRole('dialog', { name: 'Alle Ausgaben löschen?' })
    const confirm = within(dialog).getByRole('button', { name: 'Endgültig löschen' })
    expect(confirm).toBeDisabled()

    await user.type(within(dialog).getByLabelText('Bestätigung'), 'löschen')
    expect(confirm).toBeEnabled()
    await user.click(confirm)

    expect(await screen.findByText('2 Ausgaben gelöscht')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(backend.requests('DELETE', '/api/expenses')).toHaveLength(1)
    expect(backend.expenses).toHaveLength(0)
    expect(backend.categories).toHaveLength(2)
  })

  it('bricht ab, ohne etwas zu löschen', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 500, categoryId: 1, date: '2026-11-01', description: 'Rewe' })
    const user = userEvent.setup()
    renderApp('/einstellungen')

    await user.click(await screen.findByRole('button', { name: 'Alle Ausgaben löschen' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Abbrechen' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(backend.requests('DELETE', '/api/expenses')).toHaveLength(0)
    expect(backend.expenses).toHaveLength(1)
  })
})
