import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockFetch } from '@/test/fetch-mock'
import { api, ApiError, UNAUTHORIZED_EVENT } from './api'
import { getToken, setToken } from './token'

const validToken = () => setToken({ token: 'abc', expiresAt: new Date(Date.now() + 3_600_000).toISOString() })

describe('api', () => {
  it('schickt das gespeicherte Token als Bearer-Header mit', async () => {
    validToken()
    const fetch = mockFetch(() => jsonResponse(200, [{ id: 1 }]))

    const result = await api<{ id: number }[]>('/api/categories')

    expect(result).toEqual([{ id: 1 }])
    const headers = fetch.mock.calls[0][1]?.headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer abc')
  })

  it('schickt ohne Token keinen Authorization-Header', async () => {
    const fetch = mockFetch(() => jsonResponse(200, {}))
    await api('/api/auth/login', { method: 'POST', body: { email: 'a', password: 'b' } })

    const init = fetch.mock.calls[0][1]!
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined()
    expect(init.body).toBe('{"email":"a","password":"b"}')
  })

  it('meldet bei 401 ab und löst das Abmelde-Ereignis aus', async () => {
    validToken()
    mockFetch(() => jsonResponse(401))
    const listener = vi.fn()
    window.addEventListener(UNAUTHORIZED_EVENT, listener)

    await expect(api('/api/expenses')).rejects.toMatchObject({ status: 401 })

    expect(getToken()).toBeNull()
    expect(listener).toHaveBeenCalledOnce()
    window.removeEventListener(UNAUTHORIZED_EVENT, listener)
  })

  it('übernimmt Meldung und Feldfehler aus Problem Details', async () => {
    mockFetch(() =>
      jsonResponse(400, { status: 400, detail: 'Ungültige Eingabe', errors: { email: 'Keine gültige E-Mail-Adresse' } }),
    )

    const error = await api('/api/auth/register', { method: 'POST', body: {} }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).message).toBe('Ungültige Eingabe')
    expect((error as ApiError).fieldErrors).toEqual({ email: 'Keine gültige E-Mail-Adresse' })
  })

  it('liefert bei 204 undefined', async () => {
    mockFetch(() => new Response(null, { status: 204 }))
    await expect(api('/api/expenses/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('meldet einen nicht erreichbaren Server verständlich', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api('/api/expenses')).rejects.toThrow('Server nicht erreichbar')
  })
})
