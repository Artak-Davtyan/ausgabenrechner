const pad = (n: number) => String(n).padStart(2, '0')

/** Heutiges Datum in lokaler Zeit als "YYYY-MM-DD". */
export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Aktueller Monat als "YYYY-MM". */
export function currentMonth(now = new Date()): string {
  return todayIso(now).slice(0, 7)
}

/**
 * Vorschlag für das Datum einer neuen Ausgabe, wenn ein bestimmter Monat
 * angezeigt wird: im aktuellen Monat heute, sonst derselbe Tag im gewählten
 * Monat (bei kürzeren Monaten der letzte Tag).
 */
export function defaultDateInMonth(month: string, now = new Date()): string {
  if (month === currentMonth(now)) return todayIso(now)
  const [year, m] = month.split('-').map(Number)
  const lastDay = new Date(year, m, 0).getDate()
  return `${month}-${pad(Math.min(now.getDate(), lastDay))}`
}

export function isValidMonth(month: string | null): month is string {
  return month !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
}

/** Verschiebt einen Monat "YYYY-MM" um delta Monate. */
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split('-').map(Number)
  const date = new Date(year, m - 1 + delta, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

/** "2026-12" → "Dezember 2026" */
export function formatMonth(month: string): string {
  const [year, m] = month.split('-').map(Number)
  return new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' }).format(new Date(year, m - 1, 1))
}

/** "2026-12-05" → "Heute", "Gestern" oder "Fr., 4. Dez." */
export function formatDay(iso: string, now = new Date()): string {
  if (iso === todayIso(now)) return 'Heute'
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (iso === todayIso(yesterday)) return 'Gestern'
  const [year, m, d] = iso.split('-').map(Number)
  const date = new Date(year, m - 1, d)
  const sameYear = year === now.getFullYear()
  return new Intl.DateTimeFormat('de-DE', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date)
}

/** Monatsnamen ohne Punkt, z. B. "Jan", "Mär", "Dez" */
export const SHORT_MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']

/** "2026-12" → "Dezember" */
export function formatMonthName(month: string): string {
  const [year, m] = month.split('-').map(Number)
  return new Intl.DateTimeFormat('de-DE', { month: 'long' }).format(new Date(year, m - 1, 1))
}

export function isValidYear(year: string | null): boolean {
  return year !== null && /^\d{4}$/.test(year) && Number(year) >= 1900
}

/** "2026-12-07" → "7. Dez." (im laufenden Jahr) bzw. "7. Dez. 2025" */
export function formatShortDate(iso: string, now = new Date()): string {
  const [year, m, d] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat('de-DE', {
    day: 'numeric',
    month: 'short',
    ...(year === now.getFullYear() ? {} : { year: 'numeric' }),
  }).format(new Date(year, m - 1, d))
}
