const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })

/** Formatiert einen Betrag in Cent, z. B. 1299 → "12,99 €". */
export function formatCents(cents: number): string {
  return euro.format(cents / 100)
}

/** Formatiert Cent für ein Eingabefeld, z. B. 1299 → "12,99". */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}

/**
 * Wandelt eine Betragseingabe in Cent um. Akzeptiert deutsche und englische
 * Schreibweise: "12", "12,5", "12,99", "1.234,56", "12.99".
 * Liefert null bei ungültiger Eingabe oder Beträgen ≤ 0.
 */
export function parseAmountToCents(input: string): number | null {
  let value = input.trim().replace(/\s|€/g, '')
  if (value === '') return null

  if (value.includes(',')) {
    // Komma ist Dezimaltrenner, Punkte sind Tausendertrenner
    value = value.replace(/\./g, '').replace(',', '.')
  } else if (/^\d+\.\d{1,2}$/.test(value)) {
    // "12.99" → englische Schreibweise
  } else {
    // "1.234" → Tausendertrenner
    value = value.replace(/\./g, '')
  }

  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null
  const [euros, fraction = ''] = value.split('.')
  const cents = Number(euros) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents) || cents <= 0) return null
  return cents
}
