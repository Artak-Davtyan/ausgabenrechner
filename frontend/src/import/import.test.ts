import { describe, expect, it } from 'vitest'
import { decodeCsv, parseCsv } from './csv'
import { PAYPAL_CSV, SPARKASSE_CSV, windows1252 } from './fixtures'
import { cleanPayee } from './payee'
import { parseGermanDate, parseSignedCents, parseStatement, UnknownFormatError } from './statement'

describe('CSV lesen', () => {
  it('erkennt Trennzeichen und Felder in Anführungszeichen', () => {
    expect(parseCsv('"a";"b; c";"d ""e"""\r\n"1";"2";"3"\r\n\r\n')).toEqual([
      ['a', 'b; c', 'd "e"'],
      ['1', '2', '3'],
    ])
    expect(parseCsv('a,b\n"x\ny",2')).toEqual([
      ['a', 'b'],
      ['x\ny', '2'],
    ])
  })

  it('liest UTF-8 mit BOM und den Windows-Zeichensatz der Sparkasse', () => {
    expect(decodeCsv(new TextEncoder().encode('﻿Rückzahlung').buffer)).toBe('Rückzahlung')
    expect(decodeCsv(windows1252('Göttinger Weg'))).toBe('Göttinger Weg')
  })
})

describe('Beträge und Daten', () => {
  it.each([
    ['-6,99', -699],
    ['1203,00', 120300],
    ['-1.240,00', -124000],
    ['0,00', 0],
    ['-5', -500],
    ['abc', null],
    ['', null],
  ])('%s → %s', (input, cents) => {
    expect(parseSignedCents(input)).toBe(cents)
  })

  it('versteht zwei- und vierstellige Jahre', () => {
    expect(parseGermanDate('09.12.26')).toBe('2026-12-09')
    expect(parseGermanDate('01.12.2026')).toBe('2026-12-01')
    expect(parseGermanDate('31.02.2026')).toBeNull()
    expect(parseGermanDate('2026-12-01')).toBeNull()
  })
})

describe('Zahlungsempfänger aufräumen', () => {
  it.each([
    ['REWE SAGT DANKE. 41650002/Musterstadt/Musterstadt /DE', 'Rewe'],
    ['OBI SAGT DANKE/OBI Bau-und Heimwerkermarkt GmbH Co/Musterstadt Nord/DE', 'OBI'],
    ['Baeckerei Kruse sagt Danke 26//MUSTERSTADT/DE', 'Baeckerei Kruse'],
    ['ROSSMANN 1757 MUSTERSTADT', 'Rossmann'],
    ['PENNY SAGT DANKE. 31302578/Hauptstr/Musterstadt /DE', 'Penny'],
    ['Beispiel SE', 'Beispiel'],
    ['Uber Payments BV', 'Uber Payments'],
    ['kleinfunk - eine Marke der Beispiel Telekom GmbH', 'kleinfunk'],
    ['Netflix Services Germany GmbH', 'Netflix Services Germany'],
    ['dm-drogerie markt GmbH + Co. KG', 'dm-drogerie markt'],
    ['Musterbank S.A.', 'Musterbank'],
    ['PayPal (Europe) S.a r.l. et Cie, SCA', 'PayPal (Europe)'],
    ['OTTO Payments GmbH', 'Otto Payments'],
    ['MAX UND ERIKA MUSTERMANN', 'Max und Erika Mustermann'],
    ['A. Beispiel GmbH//Musterstadt/DE', 'A. Beispiel'],
  ])('%s → %s', (raw, clean) => {
    expect(cleanPayee(raw)).toBe(clean)
  })
})

describe('Sparkasse (CSV-CAMT)', () => {
  const statement = parseStatement(decodeCsv(windows1252(SPARKASSE_CSV)))

  it('liest nur gebuchte Ausgaben, neueste zuerst', () => {
    expect(statement.source).toBe('Sparkasse (CSV-CAMT)')
    expect(statement.rows.map((r) => [r.date, r.amountCents, r.payee])).toEqual([
      ['2026-12-09', 5921, 'Spieleladen'],
      ['2026-12-02', 1000, 'Bargeld'],
      ['2026-12-02', 2588, 'Rewe'],
      ['2026-12-02', 1999, 'OBI'],
      ['2026-12-02', 849, 'Amazon'],
      ['2026-12-02', 849, 'Amazon'],
      ['2026-12-02', 124000, 'Max und Erika Mustermann'],
      ['2026-11-30', 1000, 'Kontoführung'],
      ['2026-11-20', 5000, 'Bargeld'],
      ['2026-11-06', 1680, 'Rossmann'],
    ])
    expect(statement.skipped).toEqual({ pending: 1, zero: 1, income: 1 })
  })

  it('nimmt bei Kartenzahlungen das Kaufdatum und trennt Bargeld an der Kasse vom Einkauf', () => {
    const rewe = statement.rows.find((r) => r.payee === 'Rewe')!
    expect(rewe.date).toBe('2026-12-02')
    expect(rewe.amountCents).toBe(2588)
    expect(rewe.note).toBeNull()
    const cash = statement.rows.find((r) => r.key === `${rewe.key}-bargeld`)!
    expect(cash).toMatchObject({ payee: 'Bargeld', amountCents: 1000, date: '2026-12-02', note: 'abgehoben bei Rewe', viaPaypal: false })
  })

  it('nimmt Abhebungen am Geldautomaten komplett als Bargeld', () => {
    const atm = statement.rows.find((r) => r.amountCents === 5000)!
    expect(atm).toMatchObject({ payee: 'Bargeld', date: '2026-11-20', note: null })
  })

  it('erkennt PayPal-Lastschriften und nimmt den Shop als Empfänger', () => {
    const paypal = statement.rows.find((r) => r.viaPaypal)!
    expect(paypal.payee).toBe('Spieleladen')
    expect(paypal.note).toBe('über PayPal')
    expect(statement.rows.filter((r) => r.viaPaypal)).toHaveLength(1)
  })

  it('vergibt stabile, eindeutige Kennungen, auch für gleiche Zeilen', () => {
    const keys = statement.rows.map((r) => r.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys.every((k) => k.startsWith('sparkasse:') && k.length <= 64)).toBe(true)
    expect(parseStatement(SPARKASSE_CSV).rows.map((r) => r.key)).toEqual(keys)
  })
})

describe('PayPal', () => {
  const statement = parseStatement(decodeCsv(new TextEncoder().encode(PAYPAL_CSV).buffer))

  it('liest nur echte Einkäufe, keine internen Buchungen', () => {
    expect(statement.source).toBe('PayPal')
    expect(statement.rows.map((r) => [r.key, r.date, r.amountCents, r.payee])).toEqual([
      ['paypal:T8', '2026-12-05', 1000, 'mobil'],
      ['paypal:T7', '2026-12-04', 3726, 'Lieferdienst'],
      ['paypal:T5', '2026-12-03', 5921, 'Spieleladen'],
    ])
    expect(statement.rows.every((r) => r.viaPaypal && r.note === 'über PayPal')).toBe(true)
    expect(statement.skipped).toEqual({ paypalInternal: 2, income: 3, currency: 1 })
  })
})

it('meldet unbekannte Formate', () => {
  expect(() => parseStatement('Datum;Betrag\n01.01.2026;-5,00')).toThrow(UnknownFormatError)
  expect(() => parseStatement('')).toThrow(UnknownFormatError)
})
