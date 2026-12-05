import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { fakeBackend } from '@/test/fake-backend'
import { renderApp } from '@/test/render-app'

const euro = (text: string | null) => text?.replace(/\s/g, ' ')

describe('Übersicht (Monatsansicht)', () => {
  it('zeigt Summe, Vergleich zum Vormonat und Kategorien, größte zuerst', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 1000, categoryId: 1, date: '2026-02-10' })
    backend.addExpense({ amountCents: 1500, categoryId: 1, date: '2026-03-02' })
    backend.addExpense({ amountCents: 500, categoryId: 1, date: '2026-03-20' })
    backend.addExpense({ amountCents: 90000, categoryId: 2, date: '2026-03-01' })
    renderApp('/?monat=2026-03')

    expect(euro((await screen.findByTestId('month-total')).textContent)).toBe('920,00 €')
    expect(screen.getByTestId('comparison')).toHaveTextContent('9100 % mehr als im Februar')
    expect(euro(screen.getByTestId('comparison').textContent)).toContain('Februar: 10,00 €')

    const zeilen = within(screen.getByRole('list', { name: 'Nach Kategorie' })).getAllByRole('listitem')
    expect(zeilen.map((z) => z.textContent?.replace(/\s/g, ' '))).toEqual([
      'Wohnen900,00 €1 Ausgabe98 %',
      'Lebensmittel20,00 €2 Ausgaben2 %',
    ])
    // Antippen führt zur gefilterten Ausgabenliste
    expect(within(zeilen[1]).getByRole('link')).toHaveAttribute('href', '/ausgaben?monat=2026-03&kategorie=1')
  })

  it('zeigt weniger Ausgaben als im Vormonat grün an und blättert zum Vormonat', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 4000, categoryId: 1, date: '2025-12-31' })
    backend.addExpense({ amountCents: 3000, categoryId: 1, date: '2026-01-15' })
    const user = userEvent.setup()
    const router = renderApp('/?monat=2026-01')

    expect(await screen.findByTestId('comparison')).toHaveTextContent('25 % weniger als im Dezember')

    await user.click(screen.getByRole('button', { name: 'Vorheriger Monat' }))
    expect(router.state.location.search).toBe('?monat=2025-12')
    await waitFor(() => expect(euro(screen.getByTestId('month-total').textContent)).toBe('40,00 €'))
    expect(screen.getByText('Im November gab es keine Ausgaben.')).toBeInTheDocument()
  })

  it('zeigt einen Hinweis, wenn es im Monat keine Ausgaben gibt', async () => {
    fakeBackend()
    renderApp('/?monat=2026-04')

    expect(await screen.findByText(/Keine Ausgaben im April 2026/)).toBeInTheDocument()
  })

  it('aktualisiert sich nach dem Erfassen einer Ausgabe', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 1000, categoryId: 1, date: '2026-03-02' })
    const user = userEvent.setup()
    renderApp('/?monat=2026-03')
    expect(euro((await screen.findByTestId('month-total')).textContent)).toBe('10,00 €')

    await user.click(screen.getByRole('button', { name: 'Ausgabe hinzufügen' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Ausgabe' })
    await user.keyboard('5')
    await user.type(within(dialog).getByLabelText('Beschreibung'), 'Bäcker')
    await user.click(await within(dialog).findByRole('button', { name: 'Lebensmittel' }))
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    // Das vorgeschlagene Datum liegt im angezeigten Monat
    expect(backend.requests('POST', '/api/expenses')[0].body.date).toMatch(/^2026-03-/)
    await waitFor(() => expect(euro(screen.getByTestId('month-total').textContent)).toBe('15,00 €'))
  })
})

describe('Statistik (Jahresansicht)', () => {
  it('zeigt Jahressumme, Durchschnitt und Kategorien des Jahres', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 120000, categoryId: 2, date: '2024-01-01' })
    backend.addExpense({ amountCents: 120000, categoryId: 2, date: '2024-12-01' })
    backend.addExpense({ amountCents: 6000, categoryId: 1, date: '2024-06-15' })
    backend.addExpense({ amountCents: 999, categoryId: 1, date: '2025-01-01' })
    renderApp('/statistik?jahr=2024')

    expect(euro((await screen.findByTestId('year-total')).textContent)).toBe('2.460,00 €')
    expect(euro(screen.getByTestId('year-average').textContent)).toBe('205,00 €')
    expect(screen.getByRole('img', { name: 'Ausgaben pro Monat 2024' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Verlauf pro Kategorie 2024' })).toBeInTheDocument()

    const zeilen = within(screen.getByRole('list', { name: 'Nach Kategorie' })).getAllByRole('listitem')
    expect(zeilen.map((z) => z.textContent?.replace(/\s/g, ' '))).toEqual([
      'Wohnen2.400,00 €Ø 200,00 € pro Monat98 %',
      'Lebensmittel60,00 €Ø 5,00 € pro Monat2 %',
    ])
  })

  it('blättert zwischen Jahren', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 999, categoryId: 1, date: '2023-05-01' })
    const user = userEvent.setup()
    const router = renderApp('/statistik?jahr=2024')

    expect(await screen.findByText('Keine Ausgaben im Jahr 2024.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Vorheriges Jahr' }))

    expect(router.state.location.search).toBe('?jahr=2023')
    await waitFor(() => expect(euro(screen.getByTestId('year-total').textContent)).toBe('9,99 €'))
  })

  it('ist von der Übersicht aus erreichbar', async () => {
    fakeBackend()
    const user = userEvent.setup()
    const router = renderApp('/?monat=2025-07')

    await user.click(await screen.findByRole('link', { name: 'Jahr 2025 ansehen →' }))

    expect(router.state.location.pathname).toBe('/statistik')
    expect(router.state.location.search).toBe('?jahr=2025')
  })
})
