/**
 * Liest den Inhalt einer CSV-Datei als Text. Bank-Exporte sind oft noch im alten
 * Windows-Zeichensatz gespeichert (Sparkasse), PayPal liefert UTF-8.
 */
export function decodeCsv(bytes: ArrayBuffer): string {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder('windows-1252').decode(bytes)
  }
  return text.replace(/^﻿/, '')
}

/**
 * Zerlegt CSV-Text in Zeilen und Felder. Trennzeichen (";" oder ",") wird aus
 * der ersten Zeile erkannt; Felder in Anführungszeichen dürfen Trennzeichen,
 * Zeilenumbrüche und verdoppelte Anführungszeichen enthalten. Leere Zeilen fallen weg.
 */
export function parseCsv(text: string): string[][] {
  const firstLine = text.slice(0, text.indexOf('\n') === -1 ? undefined : text.indexOf('\n'))
  const delimiter = count(firstLine, ';') >= count(firstLine, ',') ? ';' : ','

  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (char === '"') {
        quoted = false
      } else {
        field += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === delimiter) {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  row.push(field)
  rows.push(row)
  return rows.filter((r) => r.some((f) => f.trim() !== ''))
}

function count(text: string, char: string): number {
  return text.split(char).length - 1
}
