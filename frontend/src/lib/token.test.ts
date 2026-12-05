import { describe, expect, it } from 'vitest'
import { clearToken, getToken, setToken } from './token'

const inOneHour = () => new Date(Date.now() + 3_600_000).toISOString()

describe('token', () => {
  it('speichert und liest ein gültiges Token', () => {
    const token = { token: 'abc', expiresAt: inOneHour() }
    setToken(token)
    expect(getToken()).toEqual(token)
  })

  it('verwirft ein abgelaufenes Token', () => {
    setToken({ token: 'abc', expiresAt: new Date(Date.now() - 1000).toISOString() })
    expect(getToken()).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('verwirft kaputte Daten', () => {
    localStorage.setItem('ausgabenrechner.auth', '{kaputt')
    expect(getToken()).toBeNull()
  })

  it('löscht das Token', () => {
    setToken({ token: 'abc', expiresAt: inOneHour() })
    clearToken()
    expect(getToken()).toBeNull()
  })
})
