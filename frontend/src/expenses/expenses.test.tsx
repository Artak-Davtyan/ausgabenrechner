import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { currentMonth, defaultDateInMonth, shiftMonth, todayIso } from '@/lib/dates'
import { fakeBackend } from '@/test/fake-backend'
import { renderApp } from '@/test/render-app'

const euro = (text: string | null) => text?.replace(/\s/g, ' ')

describe('Ausgaben erfassen', () => {
  it('Schnelleingabe: Betrag tippen, Kategorie antippen, speichern', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/ausgaben')

    await user.click(await screen.findByRole('button', { name: 'Ausgabe hinzufügen' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Ausgabe' })

    // Betragsfeld hat direkt den Fokus
    expect(within(dialog).getByLabelText('Betrag')).toHaveFocus()
    await user.keyboard('12,99')
    await user.type(within(dialog).getByLabelText('Beschreibung'), 'Rewe')
    await user.click(await within(dialog).findByRole('button', { name: 'Lebensmittel' }))
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(backend.requests('POST', '/api/expenses')[0].body).toEqual({
      amountCents: 1299,
      description: 'Rewe',
      categoryId: 1,
      date: todayIso(),
      note: null,
    })
    expect(await screen.findByText('12,99 € gespeichert')).toBeInTheDocument()
    expect(euro(screen.getByTestId('month-total').textContent)).toBe('12,99 €')
    // In der Liste steht die Beschreibung oben, die Kategorie darunter
    const eintrag = screen.getByRole('button', { name: /Rewe/ })
    expect(eintrag).toHaveTextContent('Lebensmittel')
  })

  it('prüft Betrag, Beschreibung und Kategorie vor dem Speichern', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Ausgabe hinzufügen' }))
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByRole('button', { name: 'Wohnen' })
    await user.type(within(dialog).getByLabelText('Betrag'), 'abc')
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    expect(within(dialog).getByText(/gültigen Betrag/)).toBeInTheDocument()
    expect(within(dialog).getByText(/wofür oder wo/)).toBeInTheDocument()
    expect(within(dialog).getByText('Bitte eine Kategorie wählen')).toBeInTheDocument()
    expect(backend.requests('POST', '/api/expenses')).toHaveLength(0)
  })

  it('speichert mit Enter, inklusive Notiz und anderem Datum', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Ausgabe hinzufügen' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByRole('button', { name: 'Wohnen' }))
    await user.clear(within(dialog).getByLabelText(/^Datum/))
    await user.type(within(dialog).getByLabelText(/^Datum/), '2026-11-01')
    await user.type(within(dialog).getByLabelText(/^Notiz/), 'Dezember')
    await user.type(within(dialog).getByLabelText('Beschreibung'), 'Miete')
    await user.type(within(dialog).getByLabelText('Betrag'), '900{Enter}')

    await waitFor(() =>
      expect(backend.requests('POST', '/api/expenses')[0]?.body).toEqual({
        amountCents: 90000,
        description: 'Miete',
        categoryId: 2,
        date: '2026-11-01',
        note: 'Dezember',
      }),
    )
  })
})

describe('Datum der Schnelleingabe', () => {
  it('schlägt nach Monatswechsel ein Datum im angezeigten Monat vor und zeigt die Ausgabe dort an', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/ausgaben')
    const vormonat = shiftMonth(currentMonth(), -1)

    await user.click(await screen.findByRole('button', { name: 'Vorheriger Monat' }))
    await user.click(screen.getByRole('button', { name: 'Ausgabe hinzufügen' }))
    const dialog = await screen.findByRole('dialog', { name: 'Neue Ausgabe' })
    expect(within(dialog).getByLabelText(/^Datum/)).toHaveValue(defaultDateInMonth(vormonat))

    await user.type(within(dialog).getByLabelText('Betrag'), '5')
    await user.type(within(dialog).getByLabelText('Beschreibung'), 'Hausmeister')
    await user.click(await within(dialog).findByRole('button', { name: 'Wohnen' }))
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(euro(screen.getByTestId('month-total').textContent)).toBe('5,00 €'))
    expect(backend.requests('POST', '/api/expenses')[0].body.date.startsWith(vormonat)).toBe(true)
  })

  it('nimmt im aktuellen Monat und auf anderen Seiten das heutige Datum', async () => {
    fakeBackend()
    const user = userEvent.setup()
    renderApp(`/ausgaben?monat=${currentMonth()}`)

    await user.click(await screen.findByRole('button', { name: 'Ausgabe hinzufügen' }))
    expect(within(await screen.findByRole('dialog')).getByLabelText(/^Datum/)).toHaveValue(todayIso())
    await user.keyboard('{Escape}')

    await user.click(screen.getAllByRole('link', { name: 'Übersicht' })[0])
    await user.click(await screen.findByRole('button', { name: 'Ausgabe hinzufügen' }))
    expect(within(await screen.findByRole('dialog')).getByLabelText(/^Datum/)).toHaveValue(todayIso())
  })
})

describe('Optionales Datum', () => {
  it('nimmt das vorgeschlagene Datum, wenn das Feld geleert wurde', async () => {
    const backend = fakeBackend()
    const user = userEvent.setup()
    renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Ausgabe hinzufügen' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Betrag'), '3,50')
    await user.type(within(dialog).getByLabelText('Beschreibung'), 'Bäcker')
    await user.click(await within(dialog).findByRole('button', { name: 'Lebensmittel' }))
    await user.clear(within(dialog).getByLabelText(/^Datum/))
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(backend.requests('POST', '/api/expenses')[0]?.body.date).toBe(todayIso()))
  })
})

describe('Ausgabenliste', () => {
  it('filtert nach Monat und Kategorie', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 1000, categoryId: 1, date: '2026-11-15' })
    backend.addExpense({ amountCents: 2000, categoryId: 1, date: '2026-12-02' })
    backend.addExpense({ amountCents: 90000, description: 'Miete', categoryId: 2, date: '2026-12-01' })
    const user = userEvent.setup()
    const router = renderApp('/ausgaben?monat=2026-12')

    expect(await screen.findByText('Miete')).toBeInTheDocument()
    expect(euro(screen.getByTestId('month-total').textContent)).toBe('920,00 €')

    await user.selectOptions(screen.getByLabelText('Kategorie filtern'), 'Lebensmittel')
    await waitFor(() => expect(euro(screen.getByTestId('month-total').textContent)).toBe('20,00 €'))
    expect(screen.queryByText('Miete')).not.toBeInTheDocument()
    expect(router.state.location.search).toBe('?monat=2026-12&kategorie=1')

    await user.click(screen.getByRole('button', { name: 'Vorheriger Monat' }))
    expect(await screen.findByText('November 2026')).toBeInTheDocument()
    await waitFor(() => expect(euro(screen.getByTestId('month-total').textContent)).toBe('10,00 €'))
    expect(backend.requests('GET', '/api/expenses').at(-1)?.url).toBe('/api/expenses?month=2026-11&categoryId=1')
  })

  it('zeigt ohne Parameter den aktuellen Monat', async () => {
    const backend = fakeBackend()
    renderApp('/ausgaben')

    expect(await screen.findByText(/Keine Ausgaben/)).toBeInTheDocument()
    expect(backend.requests('GET', '/api/expenses')[0].url).toBe(`/api/expenses?month=${currentMonth()}`)
  })

  it('bearbeitet und löscht eine Ausgabe', async () => {
    const backend = fakeBackend()
    backend.addExpense({ amountCents: 1299, description: 'Markt', categoryId: 1, date: '2026-12-02', note: 'Wocheneinkauf' })
    const user = userEvent.setup()
    renderApp('/ausgaben?monat=2026-12')

    await user.click(await screen.findByRole('button', { name: /Markt/ }))
    let dialog = await screen.findByRole('dialog', { name: 'Ausgabe bearbeiten' })
    const amount = within(dialog).getByLabelText('Betrag')
    expect(amount).toHaveValue('12,99')
    expect(within(dialog).getByLabelText('Beschreibung')).toHaveValue('Markt')
    expect(within(dialog).getByLabelText(/^Notiz/)).toHaveValue('Wocheneinkauf')
    expect(within(dialog).getByRole('button', { name: 'Lebensmittel' })).toHaveAttribute('aria-pressed', 'true')

    await user.clear(amount)
    await user.type(amount, '15')
    await user.click(within(dialog).getByRole('button', { name: 'Wohnen' }))
    await user.click(within(dialog).getByRole('button', { name: 'Speichern' }))

    await waitFor(() => expect(euro(screen.getByTestId('month-total').textContent)).toBe('15,00 €'))
    expect(backend.requests('PUT', '/api/expenses/')[0].body).toMatchObject({
      amountCents: 1500,
      description: 'Markt',
      categoryId: 2,
    })

    await user.click(screen.getByRole('button', { name: /Markt/ }))
    dialog = await screen.findByRole('dialog', { name: 'Ausgabe bearbeiten' })
    await user.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    await user.click(within(dialog).getByRole('button', { name: 'Wirklich löschen?' }))

    expect(await screen.findByText(/Keine Ausgaben/)).toBeInTheDocument()
    expect(backend.expenses).toHaveLength(0)
  })
})
