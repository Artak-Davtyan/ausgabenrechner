const STORAGE_KEY = 'ausgabenrechner.auth'

export interface StoredToken {
  token: string
  /** Ablaufzeitpunkt als ISO-String, wie ihn das Backend liefert */
  expiresAt: string
}

/** Liefert das gespeicherte Token oder null, wenn keins da oder es abgelaufen ist. */
export function getToken(): StoredToken | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    const stored = JSON.parse(raw) as StoredToken
    if (!stored.token || !(Date.parse(stored.expiresAt) > Date.now())) {
      clearToken()
      return null
    }
    return stored
  } catch {
    clearToken()
    return null
  }
}

export function setToken(token: StoredToken): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(token))
}

export function clearToken(): void {
  localStorage.removeItem(STORAGE_KEY)
}
