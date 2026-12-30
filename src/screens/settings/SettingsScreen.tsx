import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { hasGoogleClientId, hasSpotifyClientId } from '@/config/env'
import {
  clearGoogleAuthError,
  disconnectGoogleDrive,
  hasGoogleDriveSession,
  isGoogleDriveExpired,
  loadGoogleIdentity,
  readGoogleAuthError,
  requestGoogleDriveAccess,
  subscribeGoogleAuth,
} from '@/media/googleAuth'
import {
  clearSpotifyAuthError,
  clearSpotifyUserSession,
  hasSpotifyUserSession,
  isSpotifyLoopbackHost,
  readSpotifyAuthError,
  startSpotifyLogin,
} from '@/media/spotifyAuth'
import { disconnectSpotifyPlayer, readSpotifyProduct } from '@/media/spotifyPlaybackApi'
import { Button } from '@/ui/Button'
import './SettingsScreen.css'

type SpotifyStatus = 'checking' | 'missing-client-id' | 'need-loopback' | 'disconnected' | 'connected' | 'need-premium' | 'expired'
type GoogleStatus = 'checking' | 'missing-client-id' | 'disconnected' | 'connected' | 'expired'

export function SettingsScreen() {
  const [spotifyStatus, setSpotifyStatus] = useState<SpotifyStatus>('checking')
  const [spotifyError, setSpotifyError] = useState<string | null>(() => readSpotifyAuthError())
  const [googleError, setGoogleError] = useState<string | null>(() => readGoogleAuthError())
  const [googleReady, setGoogleReady] = useState(false)
  const [googleTick, setGoogleTick] = useState(0)
  const googleStatus = readGoogleStatus()

  useEffect(() => subscribeGoogleAuth(() => setGoogleTick((value) => value + 1)), [])

  useEffect(() => {
    if (spotifyError) {
      clearSpotifyAuthError()
    }

    let cancelled = false

    async function loadSpotifyStatus() {
      if (!hasSpotifyClientId()) {
        setSpotifyStatus('missing-client-id')
        return
      }

      if (!isSpotifyLoopbackHost() && isLocalHostName(window.location.hostname)) {
        setSpotifyStatus('need-loopback')
        return
      }

      if (!hasSpotifyUserSession()) {
        setSpotifyStatus('disconnected')
        return
      }

      const product = await readSpotifyProduct()
      if (cancelled) {
        return
      }

      if (product === 'logged-out') {
        setSpotifyStatus('expired')
        return
      }

      if (product === 'not-premium') {
        setSpotifyStatus('need-premium')
        return
      }

      setSpotifyStatus('connected')
    }

    void loadSpotifyStatus()
    return () => {
      cancelled = true
    }
  }, [spotifyError])

  useEffect(() => {
    if (googleError) {
      clearGoogleAuthError()
    }

    if (!hasGoogleClientId()) {
      return
    }

    let cancelled = false
    void loadGoogleIdentity().then((ready) => {
      if (!cancelled) {
        setGoogleReady(ready)
      }
    })

    return () => {
      cancelled = true
    }
  }, [googleError, googleTick])

  async function connectGoogle() {
    const result = await requestGoogleDriveAccess()
    if (result !== 'ok') {
      setGoogleError(readGoogleAuthError())
      clearGoogleAuthError()
    }
  }

  async function disconnectGoogle() {
    await disconnectGoogleDrive()
    setGoogleError(null)
  }

  function disconnectSpotify() {
    disconnectSpotifyPlayer()
    clearSpotifyUserSession()
    setSpotifyStatus('disconnected')
    setSpotifyError(null)
  }

  return (
    <main className="settings-screen">
      <header className="settings-header">
        <div>
          <p className="settings-kicker">Новогодние квизы</p>
          <h1>Настройки</h1>
        </div>
        <Link className="settings-home" to="/">
          На стартовую
        </Link>
      </header>
      <section className="settings-grid">
        <article className="settings-card">
          <h2>Spotify</h2>
          <p className="settings-status">{spotifyStatusLabel(spotifyStatus)}</p>
          {spotifyError ? <p className="settings-error">{spotifyError}</p> : null}
          <div className="settings-actions">
            <Button
              onClick={() => void startSpotifyLogin()}
              disabled={spotifyStatus === 'checking' || spotifyStatus === 'missing-client-id' || spotifyStatus === 'need-loopback'}
            >
              Подключить Spotify
            </Button>
            <Button
              tone="ghost"
              onClick={disconnectSpotify}
              disabled={spotifyStatus === 'disconnected' || spotifyStatus === 'checking' || spotifyStatus === 'missing-client-id'}
            >
              Отключить Spotify
            </Button>
          </div>
        </article>
        <article className="settings-card">
          <h2>Google Диск</h2>
          <p className="settings-status">{googleStatusLabel(googleStatus)}</p>
          {googleError ? <p className="settings-error">{googleError}</p> : null}
          <div className="settings-actions">
            <Button
              onClick={() => void connectGoogle()}
              disabled={!googleReady || googleStatus === 'missing-client-id'}
            >
              Подключить Google Диск
            </Button>
            <Button
              tone="ghost"
              onClick={() => void disconnectGoogle()}
              disabled={googleStatus === 'disconnected' || googleStatus === 'missing-client-id'}
            >
              Отключить Google Диск
            </Button>
          </div>
        </article>
      </section>
    </main>
  )
}

function spotifyStatusLabel(status: SpotifyStatus): string {
  if (status === 'checking') {
    return 'Проверяем Spotify…'
  }

  if (status === 'missing-client-id') {
    return 'Не задан VITE_SPOTIFY_CLIENT_ID.'
  }

  if (status === 'need-loopback') {
    return 'Для входа в Spotify откройте приложение по адресу http://127.0.0.1:5173/'
  }

  if (status === 'connected') {
    return 'Spotify подключён.'
  }

  if (status === 'need-premium') {
    return 'Нужен Spotify Premium.'
  }

  if (status === 'expired') {
    return 'Сессия Spotify истекла. Подключите снова.'
  }

  return 'Spotify не подключён.'
}

function readGoogleStatus(): GoogleStatus {
  if (!hasGoogleClientId()) {
    return 'missing-client-id'
  }

  if (isGoogleDriveExpired()) {
    return 'expired'
  }

  if (hasGoogleDriveSession()) {
    return 'connected'
  }

  return 'disconnected'
}

function googleStatusLabel(status: GoogleStatus): string {
  if (status === 'checking') {
    return 'Проверяем Google Диск…'
  }

  if (status === 'missing-client-id') {
    return 'Не задан VITE_GOOGLE_CLIENT_ID.'
  }

  if (status === 'connected') {
    return 'Google Диск подключён.'
  }

  if (status === 'expired') {
    return 'Сессия Google Диска истекла. Подключите снова.'
  }

  return 'Google Диск не подключён.'
}

function isLocalHostName(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
}
