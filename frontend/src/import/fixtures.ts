// Erfundene Beispiel-Exporte im Format der Sparkasse (CSV-CAMT V2) und von PayPal (Aktivitätsdownload).
// Aufbau und Spalten entsprechen den echten Dateien, alle Namen, Konten und Beträge sind ausgedacht.

const SPARKASSE_HEADER =
  '"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Glaeubiger ID";"Mandatsreferenz";"Kundenreferenz (End-to-End)";"Sammlerreferenz";"Lastschrift Ursprungsbetrag";"Auslagenersatz Ruecklastschrift";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"BIC (SWIFT-Code)";"Betrag";"Waehrung";"Info"'

function sparkasseLine(f: {
  date: string
  text: string
  purpose: string
  payee: string
  amount: string
  info?: string
  reference?: string
}) {
  return [
    'DE00100000000012345678',
    f.date,
    f.date,
    f.text,
    f.purpose,
    '',
    '',
    f.reference ?? '',
    '',
    '',
    '',
    f.payee,
    'DE00200000000087654321',
    'TESTDEFFXXX',
    f.amount,
    'EUR',
    f.info ?? 'Umsatz gebucht',
  ]
    .map((v) => `"${v}"`)
    .join(';')
}

export const SPARKASSE_CSV = [
  SPARKASSE_HEADER,
  sparkasseLine({ date: '09.12.26', text: 'FOLGELASTSCHRIFT', purpose: '1055/. Streamingdienst GmbH, Ihr Einkauf bei Streamingdienst GmbH ', payee: 'PayPal Europe S.a.r.l. et Cie S.C.A', amount: '-6,99', info: 'Umsatz vorgemerkt' }),
  sparkasseLine({ date: '09.12.26', text: 'FOLGELASTSCHRIFT', purpose: '1056/. Spieleladen Ltd, Ihr Einkauf bei Spieleladen Ltd ', payee: 'PayPal Europe S.a.r.l. et Cie S.C.A', amount: '-59,21' }),
  sparkasseLine({ date: '03.12.26', text: 'KARTENZAHL. MIT BARAUSZAHL.', purpose: '2026-12-02T15:02 Debitk.0 2029-12 Bargeldausz. 10,00 EUR ', payee: 'REWE SAGT DANKE. 41650002/Musterstadt/Musterstadt /DE', amount: '-35,88', reference: 'R1' }),
  sparkasseLine({ date: '03.12.26', text: 'KARTENZAHLUNG', purpose: '2026-12-02T16:00 Debitk.0 2029-12 ', payee: 'OBI SAGT DANKE/OBI Bau-und Heimwerkermarkt GmbH Co/Musterstadt/DE', amount: '-19,99', reference: 'O1' }),
  // Zweimal exakt derselbe Einkauf
  sparkasseLine({ date: '02.12.26', text: 'FOLGELASTSCHRIFT', purpose: '304-1 AMZN Mktp DE X1 ', payee: 'AMAZON PAYMENTS EUROPE S.C.A.', amount: '-8,49' }),
  sparkasseLine({ date: '02.12.26', text: 'FOLGELASTSCHRIFT', purpose: '304-1 AMZN Mktp DE X1 ', payee: 'AMAZON PAYMENTS EUROPE S.C.A.', amount: '-8,49' }),
  sparkasseLine({ date: '02.12.26', text: 'ONLINE-UEBERWEISUNG', purpose: 'Miete - Göttinger Weg 1 ', payee: 'Max und Erika Mustermann', amount: '-1.240,00' }),
  sparkasseLine({ date: '01.12.26', text: 'ABSCHLUSS', purpose: 'Abrechnung siehe Anlage ', payee: '', amount: '0,00' }),
  sparkasseLine({ date: '30.11.26', text: 'ENTGELTABSCHLUSS', purpose: 'Entgeltabrechnung siehe Anlage ', payee: '', amount: '-10,00' }),
  sparkasseLine({ date: '30.11.26', text: 'GUTSCHR. UEBERWEISUNG', purpose: 'Gehalt November ', payee: 'Beispiel GmbH', amount: '2500,00' }),
  sparkasseLine({ date: '21.11.26', text: 'BARGELDAUSZAHLUNG', purpose: '2026-11-20T10:00 Debitk.0 2029-12 ', payee: 'SPARKASSE MUSTERSTADT', amount: '-50,00' }),
  sparkasseLine({ date: '06.11.26', text: 'SEPA-ELV-LASTSCHRIFT', purpose: 'ROSSMANN 1757 MUSTERSTADT ', payee: 'ROSSMANN 1757 MUSTERSTADT', amount: '-16,80' }),
].join('\r\n')

const PAYPAL_HEADER =
  '"Datum","Uhrzeit","Zeitzone","Beschreibung","Währung","Brutto","Entgelt","Netto","Guthaben","Transaktionscode","Absender E-Mail-Adresse","Name","Name der Bank","Bankkonto","Versand- und Bearbeitungsgebühr","Umsatzsteuer","Rechnungsnummer","Zugehöriger Transaktionscode"'

function paypalLine(f: { date: string; type: string; amount: string; code: string; name: string; currency?: string }) {
  return [f.date, '12:00:00', 'Europe/Berlin', f.type, f.currency ?? 'EUR', f.amount, '0,00', f.amount, '0,00', f.code, '', f.name, '', '', '0,00', '0,00', '', '']
    .map((v) => `"${v}"`)
    .join(',')
}

export const PAYPAL_CSV =
  '﻿' +
  [
    PAYPAL_HEADER,
    paypalLine({ date: '01.12.2026', type: 'Allgemeine Zahlung', amount: '-208,91', code: 'T1', name: 'PayPal (Europe) S.à r.l. et Cie, SCA' }),
    paypalLine({ date: '01.12.2026', type: 'Bankgutschrift auf PayPal-Konto', amount: '208,91', code: 'T2', name: '' }),
    paypalLine({ date: '02.12.2026', type: 'Allgemeine Zahlung per Käuferkredit', amount: '-199,98', code: 'T3', name: '' }),
    paypalLine({ date: '02.12.2026', type: 'Rückzahlung', amount: '199,98', code: 'T4', name: 'Versandhaus GmbH' }),
    paypalLine({ date: '03.12.2026', type: 'Zahlung im Einzugsverfahren mit Zahlungsrechnung', amount: '-59,21', code: 'T5', name: 'Spieleladen Ltd' }),
    paypalLine({ date: '03.12.2026', type: 'Bankgutschrift auf PayPal-Konto', amount: '59,21', code: 'T6', name: '' }),
    paypalLine({ date: '04.12.2026', type: 'PayPal Express-Zahlung', amount: '-37,26', code: 'T7', name: 'Lieferdienst SE' }),
    paypalLine({ date: '05.12.2026', type: 'PayPal Express-Zahlung', amount: '-10,00', code: 'T8', name: 'mobil - eine Marke der Telefon GmbH' }),
    paypalLine({ date: '06.12.2026', type: 'PayPal Express-Zahlung', amount: '-15,00', code: 'T9', name: 'US Shop Inc.', currency: 'USD' }),
  ].join('\r\n')

/** Kodiert Text im Windows-Zeichensatz, wie ihn die Sparkasse liefert (nur Latin-1-Zeichen) */
export function windows1252(text: string): ArrayBuffer {
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  return bytes.buffer
}
