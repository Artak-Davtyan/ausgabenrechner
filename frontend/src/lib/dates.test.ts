import { describe, expect, it } from 'vitest'
import { currentMonth, defaultDateInMonth, formatDay, formatMonth, formatMonthName, formatShortDate, isValidMonth, isValidYear, shiftMonth, todayIso } from './dates'

const now = new Date(2026, 11, 5, 23, 30) // 5. Dezember 2026, spät abends (lokale Zeit)

describe('dates', () => {
  it('liefert heute in lokaler Zeit', () => {
    expect(todayIso(now)).toBe('2026-12-05')
    expect(currentMonth(now)).toBe('2026-12')
  })

  it('verschiebt Monate über Jahresgrenzen', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })

  it('schlägt im gewählten Monat denselben Tag vor', () => {
    expect(defaultDateInMonth('2026-12', now)).toBe('2026-12-05')
    expect(defaultDateInMonth('2026-11', now)).toBe('2026-11-05')
    expect(defaultDateInMonth('2027-03', now)).toBe('2027-03-05')
  })

  it('nimmt in kürzeren Monaten den letzten Tag', () => {
    const am31 = new Date(2026, 11, 31)
    expect(defaultDateInMonth('2026-11', am31)).toBe('2026-11-30')
    expect(defaultDateInMonth('2026-02', am31)).toBe('2026-02-28')
    expect(defaultDateInMonth('2028-02', am31)).toBe('2028-02-29')
  })

  it('prüft das Monatsformat', () => {
    expect(isValidMonth('2026-12')).toBe(true)
    expect(isValidMonth('2026-13')).toBe(false)
    expect(isValidMonth('Dezember')).toBe(false)
    expect(isValidMonth(null)).toBe(false)
  })

  it('formatiert Monat und Tag auf Deutsch', () => {
    expect(formatMonth('2026-12')).toBe('Dezember 2026')
    expect(formatDay('2026-12-05', now)).toBe('Heute')
    expect(formatDay('2026-12-04', now)).toBe('Gestern')
    expect(formatDay('2026-12-01', now)).toBe('Di., 1. Dez.')
  })
})

describe('Jahre und Monatsnamen', () => {
  it('prüft Jahre aus der URL', () => {
    expect(isValidYear('2026')).toBe(true)
    expect(isValidYear('26')).toBe(false)
    expect(isValidYear('abcd')).toBe(false)
    expect(isValidYear('0001')).toBe(false)
    expect(isValidYear(null)).toBe(false)
  })

  it('nennt den Monatsnamen', () => {
    expect(formatMonthName('2026-03')).toBe('März')
  })
})

it('kurzes Datum ohne Wochentag', () => {
  const now = new Date(2026, 11, 9)
  expect(formatShortDate('2026-12-07', now)).toBe('7. Dez.')
  expect(formatShortDate('2025-03-01', now)).toBe('1. März 2025')
})
