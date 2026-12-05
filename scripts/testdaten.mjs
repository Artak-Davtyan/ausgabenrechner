// Legt Testdaten für die Entwicklung an: ein eigenes Testkonto mit Ausgaben der letzten 24 Monate.
// Echte Konten werden nicht angefasst. Das Backend muss laufen (start.cmd).
//
//   node scripts/testdaten.mjs            Testdaten (neu) anlegen, vorhandene Testausgaben werden ersetzt
//   node scripts/testdaten.mjs --loeschen Alle Ausgaben des Testkontos löschen
//
// Am Ende des Projekts: mit --loeschen aufräumen und dieses Skript entfernen.

const API = process.env.BACKEND_URL ?? 'http://localhost:8080'
const TEST_EMAIL = 'test@ausgabenrechner.local'
const TEST_PASSWORD = 'testdaten123'
const MONTHS = 24

async function api(path, { method = 'GET', body, token } = {}) {
  let response
  try {
    response = await fetch(API + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(`Backend unter ${API} nicht erreichbar. Läuft es? (start.cmd)`)
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    const error = new Error(`${method} ${path}: ${response.status} ${problem.detail ?? ''}`)
    error.status = response.status
    throw error
  }
  return response.status === 204 ? undefined : response.json()
}

async function login() {
  const credentials = { email: TEST_EMAIL, password: TEST_PASSWORD }
  try {
    return (await api('/api/auth/register', { method: 'POST', body: credentials })).token
  } catch (error) {
    if (error.status !== 409) throw error
    return (await api('/api/auth/login', { method: 'POST', body: credentials })).token
  }
}

async function deleteAll(token) {
  const expenses = await api('/api/expenses', { token })
  await inBatches(expenses, (e) => api(`/api/expenses/${e.id}`, { method: 'DELETE', token }))
  return expenses.length
}

/** Schickt Anfragen in kleinen Gruppen parallel, damit es schnell geht, ohne das Backend zu überlasten. */
async function inBatches(items, fn, size = 10) {
  for (let i = 0; i < items.length; i += size) {
    await Promise.all(items.slice(i, i + size).map(fn))
  }
}

/** Zufallszahlen mit festem Startwert: jeder Lauf erzeugt dieselben Daten. */
function random(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

const pad = (n) => String(n).padStart(2, '0')

/** Erzeugt die Ausgaben als Liste von { description, category, cents, date, note }. */
function generateExpenses(today = new Date()) {
  const rnd = random(42)
  const between = (min, max) => Math.round(min + rnd() * (max - min))
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const result = []

  for (let offset = MONTHS - 1; offset >= 0; offset--) {
    const first = new Date(today.getFullYear(), today.getMonth() - offset, 1)
    const year = first.getFullYear()
    const month = first.getMonth() + 1
    const daysInMonth = new Date(year, month, 0).getDate()
    // Im laufenden Monat nur bis heute
    const lastDay = offset === 0 ? today.getDate() : daysInMonth
    const add = (day, category, description, cents, note = null) => {
      if (day <= lastDay) result.push({ description, category, cents, date: `${year}-${pad(month)}-${pad(day)}`, note })
    }
    const randomDay = () => between(1, lastDay)

    // Wohnen: Miete steigt ab dem zweiten Jahr, Strom alle zwei Monate
    add(1, 'Wohnen', 'Miete', offset >= 12 ? 92000 : 95000)
    if (month % 2 === 0) add(15, 'Wohnen', 'Stadtwerke', between(9000, 11000), 'Strom')

    // Abos
    add(3, 'Abos', 'Netflix', 1799)
    add(5, 'Abos', 'Spotify', 1099)
    add(10, 'Abos', 'Fitnessstudio', 2990)
    if (month === 3) add(12, 'Abos', 'Amazon Prime', 8990, 'Jahresbeitrag')

    // Lebensmittel: mehrmals pro Woche, im Dezember etwas mehr
    const shops = ['Rewe', 'Rewe', 'Lidl', 'Aldi', 'Edeka', 'Bäcker', 'dm']
    for (let i = 0; i < between(9, 13); i++) {
      const shop = pick(shops)
      const cents = shop === 'Bäcker' ? between(350, 900) : shop === 'dm' ? between(800, 3500) : between(1200, 7500)
      add(randomDay(), 'Lebensmittel', shop, month === 12 ? Math.round(cents * 1.25) : cents)
    }

    // Takeout
    for (let i = 0; i < between(2, 5); i++) {
      add(randomDay(), 'Takeout', pick(['Lieferando', 'Döner', 'Pizzeria', 'Sushi']), between(900, 3800))
    }

    // Mobilität: Tanken, Deutschlandticket, gelegentlich Werkstatt (bewusster Ausreißer)
    add(1, 'Mobilität', 'Deutschlandticket', offset >= 12 ? 4900 : 5800)
    for (let i = 0; i < between(1, 2); i++) add(randomDay(), 'Mobilität', 'Tanken', between(5500, 8500))
    if (offset === 7) add(18, 'Mobilität', 'Werkstatt', 64000, 'Inspektion und Bremsen')

    // Entertainment: Kino, Konzerte, im Sommer mehr
    for (let i = 0; i < between(0, 2) + (month >= 6 && month <= 8 ? 1 : 0); i++) {
      add(randomDay(), 'Entertainment', pick(['Kino', 'Steam', 'Konzert', 'Bowling', 'Bar']), between(1200, 6500))
    }

    // Sonstiges: Geschenke im Dezember, Urlaub im August
    if (rnd() < 0.5) add(randomDay(), 'Sonstiges', pick(['Amazon', 'IKEA', 'Friseur', 'Apotheke']), between(1500, 8000))
    if (month === 12) {
      add(10, 'Sonstiges', 'Weihnachtsgeschenke', between(15000, 25000))
      add(18, 'Sonstiges', 'Weihnachtsmarkt', between(3000, 6000))
    }
    if (month === 8) add(2, 'Sonstiges', 'Urlaub', between(60000, 90000), 'Ferienwohnung')
  }
  return result.sort((a, b) => a.date.localeCompare(b.date))
}

async function main() {
  const onlyDelete = process.argv.includes('--loeschen')
  const token = await login()

  const deleted = await deleteAll(token)
  if (deleted > 0) console.log(`${deleted} vorhandene Testausgaben gelöscht.`)
  if (onlyDelete) {
    console.log('Fertig. Das Testkonto ist jetzt leer.')
    return
  }

  const categories = await api('/api/categories', { token })
  const categoryId = (name) => (categories.find((c) => c.name === name) ?? categories[0]).id
  const expenses = generateExpenses()
  await inBatches(expenses, (e) =>
    api('/api/expenses', {
      method: 'POST',
      token,
      body: { amountCents: e.cents, description: e.description, categoryId: categoryId(e.category), date: e.date, note: e.note },
    }),
  )

  const total = expenses.reduce((sum, e) => sum + e.cents, 0)
  console.log(`${expenses.length} Testausgaben von ${expenses[0].date} bis ${expenses.at(-1).date} angelegt,`)
  console.log(`zusammen ${(total / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}.`)
  console.log('')
  console.log('Anmelden mit:')
  console.log(`  E-Mail:   ${TEST_EMAIL}`)
  console.log(`  Passwort: ${TEST_PASSWORD}`)
}

main().catch((error) => {
  console.error(`Fehler: ${error.message}`)
  process.exit(1)
})
