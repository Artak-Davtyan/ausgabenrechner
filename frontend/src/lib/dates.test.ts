import { describe, expect, it } from 'vitest'
import { currentMonth, formatDay, formatMonth, isValidMonth, shiftMonth, todayIso } from './dates'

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
