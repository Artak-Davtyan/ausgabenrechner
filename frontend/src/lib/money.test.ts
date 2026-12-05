import { describe, expect, it } from 'vitest'
import { centsToInput, formatCents, formatCentsCompact, parseAmountToCents, percentChange, percentShare } from './money'

describe('parseAmountToCents', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12,99', 1299],
    ['0,99', 99],
    [',5', null],
    ['12.99', 1299],
    ['12.9', 1290],
    ['1.234,56', 123456],
    ['1.234', 123400],
    [' 7,00 € ', 700],
  ])('"%s" → %s', (input, expected) => {
    expect(parseAmountToCents(input)).toBe(expected)
  })

  it.each(['', 'abc', '0', '0,00', '-5', '12,999', '12,,5', '1e3'])('lehnt "%s" ab', (input) => {
    expect(parseAmountToCents(input)).toBeNull()
  })
})

describe('Formatierung', () => {
  it('formatiert Cent als Euro', () => {
    expect(formatCents(1299).replace(/\s/g, ' ')).toBe('12,99 €')
    expect(formatCents(123456).replace(/\s/g, ' ')).toBe('1.234,56 €')
  })

  it('bereitet Cent für das Eingabefeld auf', () => {
    expect(centsToInput(1299)).toBe('12,99')
    expect(centsToInput(500)).toBe('5,00')
  })
})

describe('Auswertungen', () => {
  it('berechnet die Veränderung zum Vormonat', () => {
    expect(percentChange(1100, 1000)).toBe(10)
    expect(percentChange(750, 1000)).toBe(-25)
    expect(percentChange(1000, 1000)).toBe(0)
    expect(percentChange(500, 0)).toBeNull()
  })

  it('berechnet Anteile', () => {
    expect(percentShare(250, 1000)).toBe(25)
    expect(percentShare(1, 3)).toBe(33)
    expect(percentShare(0, 0)).toBe(0)
  })

  it('kürzt große Beträge für Diagrammachsen', () => {
    expect(formatCentsCompact(0).replace(/\s/g, ' ')).toBe('0 €')
    expect(formatCentsCompact(123456).replace(/\s/g, ' ')).toBe('1.235 €')
    expect(formatCentsCompact(12345600).replace(/\s/g, ' ')).toBe('123.456 €')
  })
})
