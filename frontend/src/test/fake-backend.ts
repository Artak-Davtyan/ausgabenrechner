import type { Category } from '@/api/categories'
import type { Expense } from '@/api/expenses'
import { setToken } from '@/lib/token'
import { jsonResponse, mockFetch } from './fetch-mock'

/**
 * Kleines In-Memory-Backend für Komponententests. Bildet die REST-Endpunkte
 * für Kategorien und Ausgaben nach, so wie sie das echte Backend anbietet.
 */
export function fakeBackend() {
  setToken({ token: 'test', expiresAt: new Date(Date.now() + 3_600_000).toISOString() })

  const categories: Category[] = [
    { id: 1, name: 'Lebensmittel', color: '#16a34a', icon: 'shopping-cart' },
    { id: 2, name: 'Wohnen', color: '#2563eb', icon: 'house' },
  ]
  const expenses: Expense[] = []
  let nextId = 100
  // Import: Herkunft der importierten Ausgaben, wie im echten Backend
  const imports = new Map<number, { key: string; payee: string; viaPaypal: boolean }>()

  const toExpense = (id: number, body: Omit<Expense, 'id' | 'categoryName' | 'categoryColor' | 'categoryIcon'>) => {
    const category = categories.find((c) => c.id === body.categoryId)!
    return {
      id,
      ...body,
      categoryName: category.name,
      categoryColor: category.color,
      categoryIcon: category.icon,
    }
  }

  const fetch = mockFetch((url, init) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost')
    const method = init.method ?? 'GET'
    const body = init.body ? JSON.parse(String(init.body)) : undefined
    const id = Number(pathname.split('/').pop())

    if (pathname === '/api/auth/me') return jsonResponse(200, { id: 1, email: 'anna@example.com' })

    if (pathname === '/api/categories' && method === 'GET') return jsonResponse(200, categories)
    if (pathname === '/api/categories' && method === 'POST') {
      const category = { id: nextId++, ...body }
      categories.push(category)
      return jsonResponse(201, category)
    }
    if (pathname.startsWith('/api/categories/') && method === 'PUT') {
      Object.assign(categories.find((c) => c.id === id)!, body)
      return jsonResponse(200, categories.find((c) => c.id === id))
    }
    if (pathname.startsWith('/api/categories/') && method === 'DELETE') {
      if (expenses.some((e) => e.categoryId === id)) {
        return jsonResponse(409, { status: 409, detail: 'Kategorie wird noch verwendet und kann nicht gelöscht werden' })
      }
      categories.splice(categories.findIndex((c) => c.id === id), 1)
      return new Response(null, { status: 204 })
    }

    if (pathname === '/api/expenses' && method === 'GET') {
      const month = searchParams.get('month')
      const categoryId = searchParams.get('categoryId')
      const result = expenses
        .filter((e) => !month || e.date.startsWith(month))
        .filter((e) => !categoryId || e.categoryId === Number(categoryId))
        .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
      return jsonResponse(200, result)
    }
    if (pathname === '/api/expenses' && method === 'POST') {
      const expense = toExpense(nextId++, body)
      expenses.push(expense)
      return jsonResponse(201, expense)
    }
    if (pathname.startsWith('/api/expenses/') && method === 'PUT') {
      const index = expenses.findIndex((e) => e.id === id)
      expenses[index] = toExpense(id, body)
      return jsonResponse(200, expenses[index])
    }
    if (pathname === '/api/expenses' && method === 'DELETE') {
      const deleted = expenses.length
      expenses.splice(0)
      imports.clear()
      return jsonResponse(200, { deleted })
    }
    if (pathname.startsWith('/api/expenses/') && method === 'DELETE') {
      expenses.splice(expenses.findIndex((e) => e.id === id), 1)
      return new Response(null, { status: 204 })
    }
    if (pathname === '/api/import/preview') return jsonResponse(200, { rows: previewImport(body.rows) })
    if (pathname === '/api/import') return jsonResponse(200, importRows(body.rows))

    if (pathname === '/api/stats/month') return jsonResponse(200, monthStats(searchParams.get('month')!))
    if (pathname === '/api/stats/year') return jsonResponse(200, yearStats(Number(searchParams.get('year'))))
    return jsonResponse(404, { status: 404, detail: 'Nicht gefunden' })
  })

  type PreviewInput = { key: string; date: string; amountCents: number; payee: string; viaPaypal: boolean }
  const source = (key: string) => key.split(':')[0]
  const days = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / 86_400_000

  function previewImport(rows: PreviewInput[]) {
    const importedKeys = new Set([...imports.values()].map((i) => i.key))
    const matched = new Set<number>()
    return rows.map((row) => {
      if (importedKeys.has(row.key)) return { key: row.key, duplicate: 'IMPORTED', match: null, description: null, categoryId: null }
      const same = row.viaPaypal
        ? expenses.find((e) => {
            const origin = imports.get(e.id)
            return origin?.viaPaypal && !matched.has(e.id) && source(origin.key) !== source(row.key) &&
              e.amountCents === row.amountCents && days(e.date, row.date) <= 7
          })
        : undefined
      if (same) matched.add(same.id)
      const byPayee = expenses.find((e) => imports.get(e.id)?.payee.toLowerCase() === row.payee.toLowerCase())
      const byDescription = expenses.find((e) => e.description.toLowerCase() === row.payee.toLowerCase())
      return {
        key: row.key,
        duplicate: same ? 'PAYPAL' : null,
        match: same ? { expenseId: same.id, description: same.description, date: same.date } : null,
        description: byPayee?.description ?? null,
        categoryId: (byPayee ?? byDescription)?.categoryId ?? categories.find((c) => c.name.toLowerCase() === row.payee.toLowerCase())?.id ?? null,
      }
    })
  }

  function importRows(rows: (PreviewInput & { description: string; categoryId: number; note: string | null })[]) {
    const importedKeys = new Set([...imports.values()].map((i) => i.key))
    let imported = 0
    for (const row of rows) {
      if (importedKeys.has(row.key)) continue
      const expense = toExpense(nextId++, {
        amountCents: row.amountCents,
        description: row.description,
        categoryId: row.categoryId,
        date: row.date,
        note: row.note,
      })
      expenses.push(expense)
      imports.set(expense.id, { key: row.key, payee: row.payee, viaPaypal: row.viaPaypal })
      imported++
    }
    return { imported, skipped: rows.length - imported }
  }

  const sum = (list: Expense[]) => list.reduce((total, e) => total + e.amountCents, 0)
  const categoryInfo = (categoryId: number) => {
    const { id, name, color, icon } = categories.find((c) => c.id === categoryId)!
    return { categoryId: id, name, color, icon }
  }
  const byTotalDesc = (a: { totalCents: number }, b: { totalCents: number }) => b.totalCents - a.totalCents

  function monthStats(month: string) {
    const [year, m] = month.split('-').map(Number)
    const previous = `${m === 1 ? year - 1 : year}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}`
    const current = expenses.filter((e) => e.date.startsWith(month))
    const before = expenses.filter((e) => e.date.startsWith(previous))
    const categoryIds = [...new Set(current.map((e) => e.categoryId))]
    return {
      month,
      totalCents: sum(current),
      previousTotalCents: sum(before),
      categories: categoryIds
        .map((id) => ({
          ...categoryInfo(id),
          totalCents: sum(current.filter((e) => e.categoryId === id)),
          count: current.filter((e) => e.categoryId === id).length,
          previousTotalCents: sum(before.filter((e) => e.categoryId === id)),
        }))
        .sort(byTotalDesc),
    }
  }

  function yearStats(year: number) {
    const inYear = expenses.filter((e) => e.date.startsWith(`${year}-`))
    const monthly = (list: Expense[]) =>
      Array.from({ length: 12 }, (_, i) => sum(list.filter((e) => Number(e.date.slice(5, 7)) === i + 1)))
    const categoryIds = [...new Set(inYear.map((e) => e.categoryId))]
    return {
      year,
      totalCents: sum(inYear),
      monthlyTotalCents: monthly(inYear),
      categories: categoryIds
        .map((id) => {
          const list = inYear.filter((e) => e.categoryId === id)
          return { ...categoryInfo(id), totalCents: sum(list), monthlyCents: monthly(list) }
        })
        .sort(byTotalDesc),
    }
  }

  const addExpense = (
    input: Pick<Expense, 'amountCents' | 'categoryId' | 'date'> & { description?: string; note?: string | null },
  ) => expenses.push(toExpense(nextId++, { description: 'Test', note: null, ...input }))

  const requests = (method: string, path: string) =>
    fetch.mock.calls
      .filter(([url, init]) => (init?.method ?? 'GET') === method && String(url).startsWith(path))
      .map(([url, init]) => ({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : undefined }))

  return { categories, expenses, addExpense, requests }
}
