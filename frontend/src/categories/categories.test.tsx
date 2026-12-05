import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { fakeBackend } from '@/test/fake-backend'
import { renderApp } from '@/test/render-app'

describe('Kategorien verwalten', () => {
  it('legt eine Kategorie mit Farbe und Icon an', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/einstellungen')

    await user.click(await screen.findByRole('button', { name: 'Neue Kategorie' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Kategorie' })
    await user.type(within(dialog).getByLabelText('Name'), 'Sport')
    await user.click(within(dialog).getByRole('button', { name: 'Farbe #dc2626' }))
    await user.click(within(dialog).getByRole('button', { name: 'Icon dumbbell' }))
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(backend.requests('POST', '/api/categories')[0].body).toEqual({
      name: 'Sport',
      color: '#dc2626',
      icon: 'dumbbell',
    })
    expect(await screen.findByRole('button', { name: 'Sport' })).toBeInTheDocument()
  })

  it('benennt eine Kategorie um', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/einstellungen')

    await user.click(await screen.findByRole('button', { name: 'Wohnen' }))
    const dialog = await screen.findByRole('dialog', { name: 'Kategorie bearbeiten' })
    const name = within(dialog).getByLabelText('Name')
    expect(name).toHaveValue('Wohnen')
    await user.clear(name)
    await user.type(name, 'Miete')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(await screen.findByRole('button', { name: 'Miete' })).toBeInTheDocument()
    expect(backend.requests('PUT', '/api/categories/2')[0].body).toEqual({
      name: 'Miete',
      color: '#2563eb',
      icon: 'house',
    })
  })

  it('zeigt einen Hinweis, wenn eine verwendete Kategorie gelöscht werden soll', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 100, categoryId: 1, date: '2026-12-01' })
    const user = userEvent.setup()
    renderApp('/einstellungen')

    await user.click(await screen.findByRole('button', { name: 'Lebensmittel' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    await user.click(within(dialog).getByRole('button', { name: 'Wirklich löschen?' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Kategorie wird noch verwendet')
    expect(backend.categories).toHaveLength(2)
  })

  it('löscht eine unbenutzte Kategorie', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/einstellungen')

    await user.click(await screen.findByRole('button', { name: 'Wohnen' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    await user.click(within(dialog).getByRole('button', { name: 'Wirklich löschen?' }))

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Wohnen' })).not.toBeInTheDocument())
    expect(backend.categories.map((c) => c.name)).toEqual(['Lebensmittel'])
  })
})
