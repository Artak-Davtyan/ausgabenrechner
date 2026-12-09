/** Rechtsformen und Zusätze, die in einer Beschreibung nur stören */
const LEGAL_FORMS = [
  /\bGmbH\s*(\+|&|und)\s*Co\.?\s*KG\b/gi,
  /\bGmbH\s+Co\b/gi,
  /\bS\.?\s?[àa]\.?\s?r\.?\s?l\.?(\s+et\s+Cie,?)?/gi,
  /\bS\.?C\.?A\.?(?=\s|,|$)/gi,
  /\bGmbH\b/gi,
  /\bAG\b/g,
  /\bSE\b/g,
  /\bKG\b/g,
  /\bS\.A\.?(?=\s|,|$)/g,
  /\bInc\b\.?/gi,
  /\bLtd\b\.?/gi,
  /\bLimited\b/gi,
  /\bB\.?V\.?(?=\s|,|$)/gi,
  /\bN\.?V\.?(?=\s|,|$)/gi,
  /\be\.\s?K\.?(?=\s|,|$)/gi,
]

const SMALL_WORDS = new Set(['UND', 'DER', 'DIE', 'DAS', 'VON', 'MIT', 'FUR', 'FÜR', 'BEI', 'AM', 'IM'])

/**
 * Text in Großbuchstaben lesbar machen: "REWE" → "Rewe", "UND" → "und".
 * Kurze Wörter bleiben groß, weil es meist Abkürzungen sind (OBI, DM) –
 * außer der ganze Name ist in Großbuchstaben ("MAX UND ERIKA" → "Max und Erika").
 */
function titleCase(text: string): string {
  const words = text.match(/[\p{L}]+/gu) ?? []
  const allCaps = words.length > 1 && text === text.toUpperCase()
  const keepUpTo = allCaps ? 2 : 3
  return text.replace(/[\p{L}]+/gu, (word) => {
    if (word !== word.toUpperCase()) return word
    if (SMALL_WORDS.has(word)) return word.toLowerCase()
    return word.length <= keepUpTo ? word : word[0] + word.slice(1).toLowerCase()
  })
}

/**
 * Macht aus dem Zahlungsempfänger einer Buchung eine kurze Beschreibung:
 * "REWE SAGT DANKE. 41650002/Musterstadt/Musterstadt /DE" → "Rewe",
 * "Beispiel SE" → "Beispiel", "ROSSMANN 1757 MUSTERSTADT" → "Rossmann".
 */
export function cleanPayee(raw: string): string {
  // Kartenzahlungen: "Händler/Straße/Ort/Land"
  let name = raw.split('/')[0]
  // "REWE SAGT DANKE. 4165…", "Baeckerei Kruse sagt Danke 26"
  name = name.replace(/\s+sagt\s+danke\b.*$/i, '')
  // "kleinfunk - eine Marke der Beispiel Telekom"
  name = name.replace(/\s+-\s+.*$/, '')
  // Filialnummern und alles danach: "ROSSMANN 1757 MUSTERSTADT"
  name = name.replace(/\s+\d[\d\s]*(\s.*)?$/, '')
  for (const form of LEGAL_FORMS) name = name.replace(form, '')
  name = name.replace(/\s{2,}/g, ' ').replace(/^[\s,.-]+|[\s,.-]+$/g, '')
  if (name === '') return raw.trim().slice(0, 100)
  return titleCase(name).slice(0, 100)
}
