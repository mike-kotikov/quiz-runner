import { mediaEnv } from '@/config/env'

const GIS_SRC = 'https://accounts.google.com/gsi/client'
const ACCESS_TOKEN_KEY = 'quiz-runner.google.access-token'
const EXPIRES_AT_KEY = 'quiz-runner.google.expires-at'
const AUTH_ERROR_KEY = 'quiz-runner.google.auth-error'
const EXPIRY_SKEW_MS = 60_000
const AUTH_EVENT = 'quiz-runner.google-auth'

export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'

type TokenResponse = {
  access_token?: string
  expires_in?: number
  error?: string
}

type TokenClient = {
  requestAccessToken: (override?: { prompt?: string }) => void
}

type GoogleAccounts = {
  oauth2: {
    initTokenClient: (config: {
      client_id: string
      scope: string
      callback: (response: TokenResponse) => void
      error_callback?: (error: { type?: string }) => void
    }) => TokenClient
    revoke: (token: string, done?: () => void) => void
  }
}

declare global {
  interface Window {
    google?: {
      accounts: GoogleAccounts
    }
  }
}

let gisPromise: Promise<GoogleAccounts> | null = null
let tokenClient: TokenClient | null = null
let pendingAccess: {
  resolve: (result: GoogleAccessResult) => void
} | null = null

export type GoogleAccessResult = 'ok' | 'cancelled' | 'failed' | 'missing-client-id'

export function hasGoogleClientId(): boolean {
  return Boolean(mediaEnv.googleClientId)
}

export function readGoogleAuthError(): string | null {
  return sessionStorage.getItem(AUTH_ERROR_KEY)
}

export function clearGoogleAuthError(): void {
  sessionStorage.removeItem(AUTH_ERROR_KEY)
}

export function hasGoogleDriveSession(): boolean {
  return Boolean(localStorage.getItem(ACCESS_TOKEN_KEY))
}

export function isGoogleDriveExpired(): boolean {
  if (!hasGoogleDriveSession()) {
    return false
  }

  return readGoogleAccessToken() === null
}

export function readGoogleAccessToken(): string | null {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)
  const expiresAt = Number(localStorage.getItem(EXPIRES_AT_KEY) ?? '0')
  if (accessToken && expiresAt - EXPIRY_SKEW_MS > Date.now()) {
    return accessToken
  }

  return null
}

export function clearGoogleDriveSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(EXPIRES_AT_KEY)
  notifyGoogleAuthChanged()
}

export function subscribeGoogleAuth(listener: () => void): () => void {
  window.addEventListener(AUTH_EVENT, listener)
  return () => window.removeEventListener(AUTH_EVENT, listener)
}

export async function loadGoogleIdentity(): Promise<boolean> {
  if (!hasGoogleClientId()) {
    return false
  }

  try {
    await ensureTokenClient()
    return true
  } catch {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Не удалось загрузить вход Google.')
    return false
  }
}

export function requestGoogleDriveAccess(): Promise<GoogleAccessResult> {
  const clientId = mediaEnv.googleClientId
  if (!clientId) {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Не задан VITE_GOOGLE_CLIENT_ID.')
    return Promise.resolve('missing-client-id')
  }

  if (!tokenClient) {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Вход Google ещё загружается. Нажмите ещё раз.')
    void loadGoogleIdentity()
    return Promise.resolve('failed')
  }

  if (pendingAccess) {
    return Promise.resolve('failed')
  }

  clearGoogleAuthError()

  return new Promise((resolve) => {
    pendingAccess = { resolve }
    tokenClient?.requestAccessToken({
      prompt: hasGoogleDriveSession() || isGoogleDriveExpired() ? '' : 'select_account',
    })
  })
}

export async function disconnectGoogleDrive(): Promise<void> {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)
  clearGoogleDriveSession()
  clearGoogleAuthError()

  if (!accessToken) {
    return
  }

  try {
    const google = await loadGis()
    await new Promise<void>((resolve) => {
      google.oauth2.revoke(accessToken, () => resolve())
    })
  } catch {
    // Local session is already cleared.
  }
}

async function ensureTokenClient(): Promise<TokenClient> {
  const clientId = mediaEnv.googleClientId
  if (!clientId) {
    throw new Error('missing-client-id')
  }

  const google = await loadGis()
  if (tokenClient) {
    return tokenClient
  }

  tokenClient = google.oauth2.initTokenClient({
    client_id: clientId,
    scope: GOOGLE_DRIVE_SCOPE,
    callback: handleTokenResponse,
    error_callback: handleTokenError,
  })
  return tokenClient
}

function loadGis(): Promise<GoogleAccounts> {
  if (window.google?.accounts.oauth2) {
    return Promise.resolve(window.google.accounts)
  }

  if (gisPromise) {
    return gisPromise
  }

  gisPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`)
    const script = existing ?? document.createElement('script')

    function onReady() {
      if (window.google?.accounts.oauth2) {
        resolve(window.google.accounts)
        return
      }

      reject(new Error('gis-missing'))
    }

    script.addEventListener('load', onReady)
    script.addEventListener('error', () => reject(new Error('gis-load')))

    if (!existing) {
      script.src = GIS_SRC
      script.async = true
      script.defer = true
      document.head.append(script)
    } else if (window.google?.accounts.oauth2) {
      onReady()
    }
  })

  return gisPromise
}

function handleTokenResponse(response: TokenResponse): void {
  const pending = pendingAccess
  pendingAccess = null

  if (response.error || !response.access_token) {
    sessionStorage.setItem(
      AUTH_ERROR_KEY,
      response.error === 'access_denied'
        ? 'Вход в Google отменён.'
        : 'Не удалось получить доступ к Google Диску.',
    )
    pending?.resolve(response.error === 'access_denied' ? 'cancelled' : 'failed')
    notifyGoogleAuthChanged()
    return
  }

  localStorage.setItem(ACCESS_TOKEN_KEY, response.access_token)
  const lifetimeSec = typeof response.expires_in === 'number' ? response.expires_in : 3600
  localStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + lifetimeSec * 1000))
  clearGoogleAuthError()
  pending?.resolve('ok')
  notifyGoogleAuthChanged()
}

function handleTokenError(error: { type?: string }): void {
  const pending = pendingAccess
  pendingAccess = null
  sessionStorage.setItem(
    AUTH_ERROR_KEY,
    error.type === 'popup_closed' || error.type === 'popup_failed_to_open'
      ? 'Вход в Google отменён.'
      : 'Не удалось открыть вход Google.',
  )
  pending?.resolve(error.type === 'popup_closed' ? 'cancelled' : 'failed')
  notifyGoogleAuthChanged()
}

function notifyGoogleAuthChanged(): void {
  window.dispatchEvent(new Event(AUTH_EVENT))
}
