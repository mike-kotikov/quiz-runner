import { mediaEnv } from '@/config/env'

const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize'
const ACCESS_TOKEN_KEY = 'quiz-runner.spotify.access-token'
const REFRESH_TOKEN_KEY = 'quiz-runner.spotify.refresh-token'
const EXPIRES_AT_KEY = 'quiz-runner.spotify.expires-at'
const VERIFIER_KEY = 'quiz-runner.spotify.pkce-verifier'
const STATE_KEY = 'quiz-runner.spotify.oauth-state'
const RETURN_HASH_KEY = 'quiz-runner.spotify.return-hash'
const AUTH_ERROR_KEY = 'quiz-runner.spotify.auth-error'
const RESUME_QUIZ_KEY = 'quiz-runner.spotify.resume-quiz'
const EXPIRY_SKEW_MS = 60_000

export const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-modify-playback-state',
].join(' ')

type TokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  error?: string
}

let refreshInFlight: Promise<string | null> | null = null
let callbackInFlight: Promise<void> | null = null

export function hasSpotifyClientId(): boolean {
  return Boolean(mediaEnv.spotifyClientId)
}

export function spotifyRedirectUri(): string {
  const { hostname, port } = window.location
  if (hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]') {
    return `http://127.0.0.1:${port || '5173'}/`
  }

  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`
  return `${window.location.origin}${base}`
}

export function isSpotifyLoopbackHost(): boolean {
  return window.location.hostname === '127.0.0.1'
}

export function readSpotifyAuthError(): string | null {
  return sessionStorage.getItem(AUTH_ERROR_KEY)
}

export function clearSpotifyAuthError(): void {
  sessionStorage.removeItem(AUTH_ERROR_KEY)
}

export function hasSpotifyUserSession(): boolean {
  return Boolean(localStorage.getItem(ACCESS_TOKEN_KEY) || localStorage.getItem(REFRESH_TOKEN_KEY))
}

export function clearSpotifyUserSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(EXPIRES_AT_KEY)
}

export async function startSpotifyLogin(): Promise<void> {
  const clientId = mediaEnv.spotifyClientId
  if (!clientId) {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Не задан VITE_SPOTIFY_CLIENT_ID.')
    return
  }

  if (window.location.hostname === 'localhost') {
    const port = window.location.port || '5173'
    window.location.replace(
      `http://127.0.0.1:${port}${window.location.pathname}${window.location.search}${window.location.hash}`,
    )
    return
  }

  const verifier = createCodeVerifier()
  const challenge = await createCodeChallenge(verifier)
  const state = createRandomString(32)
  sessionStorage.setItem(VERIFIER_KEY, verifier)
  sessionStorage.setItem(STATE_KEY, state)
  sessionStorage.setItem(RETURN_HASH_KEY, window.location.hash)
  clearSpotifyAuthError()

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: spotifyRedirectUri(),
    state,
    scope: SPOTIFY_SCOPES,
    code_challenge_method: 'S256',
    code_challenge: challenge,
  })

  window.location.assign(`${AUTHORIZE_URL}?${params.toString()}`)
}

export function completeSpotifyCallbackIfPresent(): Promise<void> {
  if (!callbackInFlight) {
    callbackInFlight = completeSpotifyCallback()
  }

  return callbackInFlight
}

export async function getSpotifyAccessToken(): Promise<string | null> {
  const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY)
  const expiresAt = Number(localStorage.getItem(EXPIRES_AT_KEY) ?? '0')
  if (accessToken && expiresAt - EXPIRY_SKEW_MS > Date.now()) {
    return accessToken
  }

  return refreshSpotifyAccessToken()
}

async function completeSpotifyCallback(): Promise<void> {
  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const error = url.searchParams.get('error')
  if (!code && !error) {
    return
  }

  const expectedState = sessionStorage.getItem(STATE_KEY)
  const verifier = sessionStorage.getItem(VERIFIER_KEY)
  const returnHash = sessionStorage.getItem(RETURN_HASH_KEY) ?? window.location.hash
  sessionStorage.removeItem(STATE_KEY)
  sessionStorage.removeItem(VERIFIER_KEY)
  sessionStorage.removeItem(RETURN_HASH_KEY)

  if (error) {
    sessionStorage.setItem(
      AUTH_ERROR_KEY,
      error === 'access_denied'
        ? 'Вход в Spotify отменён.'
        : 'Не удалось войти в Spotify.',
    )
    finishSpotifyReturn(returnHash)
    return
  }

  if (!code || !state || !expectedState || state !== expectedState || !verifier) {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Не удалось подтвердить вход в Spotify.')
    finishSpotifyReturn(returnHash)
    return
  }

  const clientId = mediaEnv.spotifyClientId
  if (!clientId) {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Не задан VITE_SPOTIFY_CLIENT_ID.')
    finishSpotifyReturn(returnHash)
    return
  }

  try {
    const tokens = await requestTokens({
      grant_type: 'authorization_code',
      code,
      redirect_uri: spotifyRedirectUri(),
      client_id: clientId,
      code_verifier: verifier,
    })
    storeTokens(tokens)
    clearSpotifyAuthError()
  } catch {
    sessionStorage.setItem(AUTH_ERROR_KEY, 'Не удалось получить доступ к Spotify.')
  }

  finishSpotifyReturn(returnHash)
}

export function shouldResumeQuizAfterSpotify(quizId: string): boolean {
  return sessionStorage.getItem(RESUME_QUIZ_KEY) === quizId
}

export function clearSpotifyQuizResume(): void {
  sessionStorage.removeItem(RESUME_QUIZ_KEY)
}

async function refreshSpotifyAccessToken(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight
  }

  refreshInFlight = refreshSpotifyAccessTokenNow().finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

async function refreshSpotifyAccessTokenNow(): Promise<string | null> {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  const clientId = mediaEnv.spotifyClientId
  if (!refreshToken || !clientId) {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  }

  try {
    const tokens = await requestTokens({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
    })
    storeTokens({
      ...tokens,
      refresh_token: tokens.refresh_token ?? refreshToken,
    })
    return tokens.access_token ?? null
  } catch (error) {
    if (error instanceof SpotifyAuthError && error.code === 'invalid_grant') {
      clearSpotifyUserSession()
      return null
    }

    return localStorage.getItem(ACCESS_TOKEN_KEY)
  }
}

async function requestTokens(body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  })
  const payload = (await response.json()) as TokenResponse
  if (!response.ok || !payload.access_token) {
    throw new SpotifyAuthError(payload.error ?? 'token_error')
  }

  return payload
}

function storeTokens({ access_token, refresh_token, expires_in }: TokenResponse): void {
  if (!access_token) {
    return
  }

  localStorage.setItem(ACCESS_TOKEN_KEY, access_token)
  if (refresh_token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token)
  }

  const lifetimeSec = typeof expires_in === 'number' ? expires_in : 3600
  localStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + lifetimeSec * 1000))
}

function finishSpotifyReturn(returnHash: string): void {
  const match = returnHash.match(/#\/quiz\/([^/?#]+)/)
  if (match?.[1]) {
    sessionStorage.setItem(RESUME_QUIZ_KEY, match[1])
  }

  restoreAppUrl(returnHash)
}

function restoreAppUrl(returnHash: string): void {
  const nextHash = returnHash.startsWith('#') ? returnHash : returnHash ? `#${returnHash}` : ''
  window.history.replaceState({}, '', `${spotifyRedirectUri()}${nextHash}`)
}

function createCodeVerifier(): string {
  return createRandomString(64)
}

async function createCodeChallenge(verifier: string): Promise<string> {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return toBase64Url(digest)
}

function createRandomString(length: number): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  const values = window.crypto.getRandomValues(new Uint8Array(length))
  return Array.from(values, (value) => alphabet[value % alphabet.length]).join('')
}

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

class SpotifyAuthError extends Error {
  readonly code: string

  constructor(code: string) {
    super(code)
    this.code = code
  }
}
