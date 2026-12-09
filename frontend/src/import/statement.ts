import { parseCsv } from './csv'
import { cleanPayee } from './payee'

/** Eine erkannte Ausgabe aus einem Kontoauszug, noch ohne Kategorie */
export interface ImportCandidate {
  /** Eindeutige Kennung, damit dieselbe Buchung nicht zweimal importiert wird */
  key: string
  /** "YYYY-MM-DD" */
  date: string
  /** Betrag der Ausgabe in Cent, immer positiv */
  amountCents: number
  /** Kurzer Name des Zahlungsempfängers, z. B. "Rewe" */
  payee: string
  viaPaypal: boolean
  note: string | null
}

export type SkipReason = 'income' | 'pending' | 'zero' | 'paypalInternal' | 'currency' | 'invalid'

export const SKIP_REASON_LABELS: Record<SkipReason, string> = {
  income: 'Gutschriften und Erstattungen',
  pending: 'noch nicht gebuchte Umsätze',
  zero: 'Buchungen über 0,00 €',
  paypalInternal: 'PayPal-interne Buchungen (Abbuchungen, Ratenkauf)',
  currency: 'Buchungen in Fremdwährung',
  invalid: 'unlesbare Zeilen',
}

export interface ParsedStatement {
  /** z. B. "Sparkasse (CSV-CAMT)" */
  source: string
  rows: ImportCandidate[]
  skipped: Partial<Record<SkipReason, number>>
}

export class UnknownFormatError extends Error {
  constructor() {
    super(
      'Das Dateiformat wurde nicht erkannt. Unterstützt werden der Sparkassen-Export „CSV-CAMT“ und der PayPal-Aktivitätsdownload (CSV).',
    )
    this.name = 'UnknownFormatError'
  }
}

/** Erkennt das Format eines Kontoauszugs und liest die Ausgaben daraus. */
export function parseStatement(text: string): ParsedStatement {
  const [header = [], ...lines] = parseCsv(text)
  const columns = header.map((h) => h.trim())
  if (hasColumns(columns, ['Buchungstag', 'Verwendungszweck', 'Beguenstigter/Zahlungspflichtiger', 'Betrag'])) {
    return parseSparkasse(columns, lines)
  }
  if (hasColumns(columns, ['Datum', 'Beschreibung', 'Brutto', 'Name', 'Transaktionscode'])) {
    return parsePaypal(columns, lines)
  }
  throw new UnknownFormatError()
}

function hasColumns(header: string[], required: string[]) {
  return required.every((column) => header.includes(column))
}

function reader(header: string[], line: string[]) {
  return (column: string) => (line[header.indexOf(column)] ?? '').trim()
}

/** Empfänger für abgehobenes Bargeld; passt zur Standardkategorie "Bargeld" */
export const CASH_PAYEE = 'Bargeld'

/** Sparkasse, Export "Excel (CSV-CAMT V2)" bzw. "V8" */
function parseSparkasse(header: string[], lines: string[][]): ParsedStatement {
  const result = new StatementBuilder('Sparkasse (CSV-CAMT)')
  const occurrences = new Map<string, number>()

  for (const line of lines) {
    const get = reader(header, line)
    const amount = parseSignedCents(get('Betrag'))
    const bookingDate = parseGermanDate(get('Buchungstag'))
    if (amount === null || bookingDate === null) {
      result.skip('invalid')
      continue
    }
    if (amount === 0) {
      result.skip('zero')
      continue
    }
    if (amount > 0) {
      result.skip('income')
      continue
    }
    if (/vorgemerkt/i.test(get('Info'))) {
      result.skip('pending')
      continue
    }
    if (get('Waehrung') && get('Waehrung') !== 'EUR') {
      result.skip('currency')
      continue
    }

    const payee = get('Beguenstigter/Zahlungspflichtiger')
    const purpose = get('Verwendungszweck')
    const viaPaypal = /paypal/i.test(payee)
    // Bei Kartenzahlungen steht der tatsächliche Zeitpunkt im Verwendungszweck: "2026-12-02T15:02 Debitk…"
    const cardDate = purpose.match(/^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}/)?.[1]
    const cash = purpose.match(/Bargeldausz\.?\s*([\d.,]+)\s*EUR/i)?.[1]

    // Gleiche Zeilen (z. B. zweimal derselbe Einkauf am selben Tag) bekommen eine laufende Nummer
    const identity = [get('Auftragskonto'), get('Buchungstag'), get('Betrag'), payee, purpose, get('Kundenreferenz (End-to-End)'), get('Kontonummer/IBAN')].join('|')
    const occurrence = (occurrences.get(identity) ?? 0) + 1
    occurrences.set(identity, occurrence)

    const key = `sparkasse:${hash(identity)}-${occurrence}`
    const date = cardDate ?? bookingDate
    const bookingText = get('Buchungstext')

    // Abhebung am Geldautomaten: komplett Bargeld
    if (/bargeld|geldautomat/i.test(bookingText) && !/karte?nzahl/i.test(bookingText)) {
      result.add({ key, date, amountCents: -amount, payee: CASH_PAYEE, viaPaypal: false, note: null })
      continue
    }

    // Kartenzahlung mit Bargeld an der Kasse: Einkauf und Bargeld als zwei Ausgaben
    const merchant = sparkassePayee(payee, purpose, bookingText, viaPaypal)
    const cashCents = cash ? (parseSignedCents(cash) ?? 0) : 0
    const splitCash = cashCents > 0 && cashCents < -amount
    if (splitCash) {
      result.add({ key: `${key}-bargeld`, date, amountCents: cashCents, payee: CASH_PAYEE, viaPaypal: false, note: `abgehoben bei ${merchant}` })
    }
    const purchaseCents = splitCash ? -amount - cashCents : -amount

    result.add({
      key,
      date,
      amountCents: purchaseCents,
      payee: merchant,
      viaPaypal,
      note: joinNotes(viaPaypal && 'über PayPal'),
    })
  }
  return result.build()
}

function sparkassePayee(payee: string, purpose: string, bookingText: string, viaPaypal: boolean): string {
  if (viaPaypal) {
    // "1055064142578/. Netflix Services Germany GmbH, Ihr Einkauf bei Netflix Services Germany GmbH"
    const shop = purpose.match(/Ihr Einkauf bei\s+(.+?)\s*$/i)?.[1]
    return shop ? cleanPayee(shop) : 'PayPal'
  }
  if (/amazon|amzn/i.test(payee)) {
    if (/prime video/i.test(purpose)) return 'Amazon Prime Video'
    if (/amznprime|amazon prime/i.test(purpose)) return 'Amazon Prime'
    return 'Amazon'
  }
  if (payee === '') {
    if (/entgelt/i.test(bookingText)) return 'Kontoführung'
    return cleanPayee(bookingText) || 'Bank'
  }
  return cleanPayee(payee)
}

/** PayPal, Aktivitätsdownload als CSV */
function parsePaypal(header: string[], lines: string[][]): ParsedStatement {
  const result = new StatementBuilder('PayPal')

  for (const line of lines) {
    const get = reader(header, line)
    const amount = parseSignedCents(get('Brutto'))
    const date = parseGermanDate(get('Datum'))
    if (amount === null || date === null) {
      result.skip('invalid')
      continue
    }
    if (amount === 0) {
      result.skip('zero')
      continue
    }
    if (amount > 0) {
      result.skip('income')
      continue
    }
    // Ohne Empfänger oder an PayPal selbst: Abbuchungen, Ratenkauf, Ausgleich des PayPal-Kontos.
    // Die eigentlichen Einkäufe stehen in eigenen Zeilen.
    const name = get('Name')
    if (name === '' || /^paypal\b/i.test(name)) {
      result.skip('paypalInternal')
      continue
    }
    if (get('Währung') && get('Währung') !== 'EUR') {
      result.skip('currency')
      continue
    }
    const code = get('Transaktionscode')
    result.add({
      key: `paypal:${code || hash(line.join('|'))}`.slice(0, 64),
      date,
      amountCents: -amount,
      payee: cleanPayee(name),
      viaPaypal: true,
      note: 'über PayPal',
    })
  }
  return result.build()
}

class StatementBuilder {
  private readonly rows: ImportCandidate[] = []
  private readonly skipped: Partial<Record<SkipReason, number>> = {}
  private readonly source: string

  constructor(source: string) {
    this.source = source
  }

  add(row: ImportCandidate) {
    this.rows.push(row)
  }

  skip(reason: SkipReason) {
    this.skipped[reason] = (this.skipped[reason] ?? 0) + 1
  }

  build(): ParsedStatement {
    // Neueste zuerst, wie in der Ausgabenliste
    const rows = [...this.rows].sort((a, b) => b.date.localeCompare(a.date))
    return { source: this.source, rows, skipped: this.skipped }
  }
}

/** "-1.234,56" → -123456, "0,00" → 0, ungültig → null */
export function parseSignedCents(value: string): number | null {
  const match = value.replace(/\s/g, '').match(/^([+-]?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/)
  if (!match) return null
  const [, sign, euros, fraction = ''] = match
  const cents = Number(euros.replace(/\./g, '')) * 100 + Number(fraction.padEnd(2, '0'))
  return sign === '-' ? -cents : cents
}

/** "09.12.26" oder "09.12.2026" → "2026-12-09" */
export function parseGermanDate(value: string): string | null {
  const match = value.match(/^(\d{2})\.(\d{2})\.(\d{2}|\d{4})$/)
  if (!match) return null
  const [, day, month, year] = match
  const iso = `${year.length === 2 ? `20${year}` : year}-${month}-${day}`
  const date = new Date(`${iso}T00:00:00`)
  return Number.isNaN(date.getTime()) || date.getDate() !== Number(day) ? null : iso
}

function joinNotes(...notes: (string | false | undefined | null)[]): string | null {
  const parts = notes.filter((n): n is string => Boolean(n))
  return parts.length ? parts.join(' · ') : null
}

/** Kurzer, stabiler Hash (cyrb53) als Hex-Text, damit die Kennung in 64 Zeichen passt */
function hash(text: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16)
}
