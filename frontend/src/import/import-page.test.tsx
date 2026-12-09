import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { fakeBackend } from '@/test/fake-backend'
import { renderApp } from '@/test/render-app'
import { PAYPAL_CSV, SPARKASSE_CSV, windows1252 } from './fixtures'

const sparkasseFile = () => new File([windows1252(SPARKASSE_CSV)], 'umsatz.CSV', { type: 'text/csv' })
const paypalFile = () => new File([PAYPAL_CSV], 'paypal.CSV', { type: 'text/csv' })

/** Zeile der Vorschau anhand von Beschreibung und Betrag */
function row(description: string, amount: string) {
  return screen
    .getAllByRole('listitem')
    .find((li) => (within(li).getByLabelText('Beschreibung') as HTMLInputElement).value === description && li.textContent?.replace(/\s/g, ' ').includes(amount))!
}

describe('Import', () => {
  it('liest einen Sparkassen-Export, lässt Kategorien zuordnen und importiert', async () => {
    const backend = fakeBackend()
    // Eine früher erfasste Ausgabe "Rewe" liefert den Kategorie-Vorschlag
    backend.addExpense({ amountCents: 500, categoryId: 1, date: '2026-11-01', description: 'Rewe' })
    backend.categories.push({ id: 3, name: 'Bargeld', color: '#ca8a04', icon: 'banknote' })
    const user = userEvent.setup()
    const router = renderApp('/ausgaben')

    await user.click(await screen.findByRole('link', { name: 'Importieren' }))
    await user.upload(screen.getByLabelText(/CSV-Datei auswählen/), sparkasseFile())

    expect(await screen.findByTestId('import-summary')).toHaveTextContent('Sparkasse (CSV-CAMT) · 10 neue Ausgaben')
    expect(screen.getByText('Übersprungen: Gutschriften und Erstattungen (1), noch nicht gebuchte Umsätze (1), Buchungen über 0,00 € (1)')).toBeInTheDocument()
    expect(within(row('Rewe', '25,88')).getByLabelText('Kategorie')).toHaveDisplayValue('Lebensmittel')
    // Bargeld an der Kasse wird eine eigene Ausgabe in der Kategorie Bargeld
    expect(within(row('Bargeld', '10,00')).getByLabelText('Kategorie')).toHaveDisplayValue('Bargeld')
    expect(within(row('Bargeld', '10,00')).getByText(/abgehoben bei Rewe/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '10 Ausgaben importieren' })).toBeDisabled()
    expect(screen.getByText(/Noch 7 Ausgaben ohne Kategorie/)).toBeInTheDocument()

    // Nur Rewe und die beiden Amazon-Einkäufe übernehmen
    await user.click(screen.getByRole('button', { name: 'Alle abwählen' }))
    await user.click(within(row('Rewe', '25,88')).getByRole('checkbox'))
    for (const item of screen.getAllByRole('listitem').filter((li) => li.textContent?.includes('8,49'))) {
      await user.click(within(item).getByRole('checkbox'))
    }
    // Kategorie und Beschreibung gelten für alle Buchungen desselben Empfängers
    const amazon = screen.getAllByRole('listitem').filter((li) => li.textContent?.includes('8,49'))
    await user.selectOptions(within(amazon[0]).getByLabelText('Kategorie'), 'Wohnen')
    await user.clear(within(amazon[0]).getByLabelText('Beschreibung'))
    await user.type(within(amazon[0]).getByLabelText('Beschreibung'), 'Amazon Haushalt')
    expect(within(amazon[1]).getByLabelText('Kategorie')).toHaveDisplayValue('Wohnen')
    expect(within(amazon[1]).getByLabelText('Beschreibung')).toHaveValue('Amazon Haushalt')

    await user.click(screen.getByRole('button', { name: '3 Ausgaben importieren' }))

    expect(await screen.findByText('3 Ausgaben importiert')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ausgaben')
    expect(router.state.location.search).toBe('?monat=2026-12')
    const sent = backend.requests('POST', '/api/import').find((r) => !r.url.includes('preview'))!.body.rows
    expect(sent).toHaveLength(3)
    expect(sent[0]).toMatchObject({ date: '2026-12-02', amountCents: 2588, description: 'Rewe', payee: 'Rewe', categoryId: 1, note: null, viaPaypal: false })
    expect(sent.slice(1).map((r: { description: string; categoryId: number }) => [r.description, r.categoryId])).toEqual([
      ['Amazon Haushalt', 2],
      ['Amazon Haushalt', 2],
    ])
    expect(await screen.findAllByRole('button', { name: /Amazon Haushalt/ })).toHaveLength(2)

    // Derselbe Export noch einmal: bereits importierte Buchungen werden erkannt, Zuordnungen gemerkt
    await user.click(await screen.findByRole('link', { name: 'Importieren' }))
    await user.upload(screen.getByLabelText(/CSV-Datei auswählen/), sparkasseFile())
    expect(await screen.findByTestId('import-summary')).toHaveTextContent('7 neue Ausgaben')
    expect(screen.getByText(/Übersprungen: schon importiert \(3\)/)).toBeInTheDocument()
  })

  it('erkennt PayPal-Zahlungen, die schon über die Sparkasse importiert wurden', async () => {
    fakeBackend()
    const user = userEvent.setup()
    renderApp('/import')

    await user.upload(await screen.findByLabelText(/CSV-Datei auswählen/), sparkasseFile())
    await screen.findByTestId('import-summary')
    await user.click(screen.getByRole('button', { name: 'Alle abwählen' }))
    const spiele = row('Spieleladen', '59,21')
    await user.click(within(spiele).getByRole('checkbox'))
    await user.selectOptions(within(spiele).getByLabelText('Kategorie'), 'Wohnen')
    await user.click(screen.getByRole('button', { name: '1 Ausgabe importieren' }))
    await screen.findByText('1 Ausgabe importiert')

    await user.click(await screen.findByRole('link', { name: 'Importieren' }))
    await user.upload(screen.getByLabelText(/CSV-Datei auswählen/), paypalFile())

    expect(await screen.findByTestId('import-summary')).toHaveTextContent('PayPal · 3 neue Ausgaben')
    const doppelt = row('Spieleladen', '59,21')
    expect(within(doppelt).getByRole('checkbox')).not.toBeChecked()
    expect(within(doppelt).getByText(/Vermutlich dieselbe PayPal-Zahlung wie „Spieleladen“/)).toBeInTheDocument()
    // Kategorie kommt aus dem gemerkten Empfänger
    expect(within(doppelt).getByLabelText('Kategorie')).toHaveDisplayValue('Wohnen')
    expect(within(row('Lieferdienst', '37,26')).getByRole('checkbox')).toBeChecked()
    expect(screen.getByRole('button', { name: '2 Ausgaben importieren' })).toBeDisabled()

    // Alle übrigen ohne Kategorie auf einmal zuordnen
    await user.selectOptions(screen.getByLabelText('Allen ohne Kategorie zuweisen'), 'Lebensmittel')
    expect(within(row('Lieferdienst', '37,26')).getByLabelText('Kategorie')).toHaveDisplayValue('Lebensmittel')
    expect(within(doppelt).getByLabelText('Kategorie')).toHaveDisplayValue('Wohnen')
    expect(screen.getByRole('button', { name: '2 Ausgaben importieren' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Ausgabe hinzufügen' })).not.toBeInTheDocument()
  })

  it('meldet Dateien in unbekanntem Format', async () => {
    fakeBackend()
    const user = userEvent.setup()
    renderApp('/import')

    await user.upload(await screen.findByLabelText(/CSV-Datei auswählen/), new File(['Datum;Betrag\n01.01.2026;-5,00'], 'x.csv'))

    expect(await screen.findByRole('alert')).toHaveTextContent('Das Dateiformat wurde nicht erkannt')
    await waitFor(() => expect(screen.queryByTestId('import-summary')).not.toBeInTheDocument())
  })
})
