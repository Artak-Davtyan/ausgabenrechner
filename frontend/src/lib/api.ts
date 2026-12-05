import { clearToken, getToken } from './token'

/** Wird ausgelöst, wenn das Backend ein Token ablehnt (401). */
export const UNAUTHORIZED_EVENT = 'ausgabenrechner:unauthorized'

/** Fehlerantwort des Backends (Problem Details). */
export class ApiError extends Error {
  readonly status: number
  /** Fehlermeldungen pro Feld bei Validierungsfehlern */
  readonly fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

/**
 * Ruft einen Backend-Endpunkt auf. Ein gespeichertes Token wird automatisch
 * als Bearer-Token mitgeschickt.
 */
export async function api<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const stored = getToken()
  if (stored) headers.Authorization = `Bearer ${stored.token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Server nicht erreichbar')
  }

  if (response.status === 401 && stored) {
    // Token abgelaufen oder ungültig: abmelden
    clearToken()
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }

  if (!response.ok) {
    throw await toApiError(response)
  }
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const problem = (await response.json()) as { detail?: string; errors?: Record<string, string> }
    return new ApiError(response.status, problem.detail ?? defaultMessage(response.status), problem.errors ?? {})
  } catch {
    return new ApiError(response.status, defaultMessage(response.status))
  }
}

function defaultMessage(status: number): string {
  if (status === 401) return 'Nicht angemeldet'
  if (status === 403) return 'Keine Berechtigung'
  if (status === 404) return 'Nicht gefunden'
  if (status >= 500) return 'Serverfehler, bitte später erneut versuchen'
  return 'Anfrage fehlgeschlagen'
}
