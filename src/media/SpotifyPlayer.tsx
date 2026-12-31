import { useEffect, useRef, useState } from 'react'
import { AuthReconnectPrompt } from '@/media/AuthReconnectPrompt'
import {
  clearSpotifyAuthError,
  hasSpotifyClientId,
  hasSpotifyUserSession,
  isSpotifyLoopbackHost,
  readSpotifyAuthError,
  startSpotifyLogin,
} from '@/media/spotifyAuth'
import {
  bumpSpotifyPlaybackEpoch,
  ensureSpotifyPlayer,
  hadSpotifyAccountError,
  pauseSpotifyPlayback,
  readSpotifyProduct,
  startSpotifyTrack,
  type SpotifyPlayerHandle,
} from '@/media/spotifyPlaybackApi'
import { stopActivePlayback } from '@/media/stopPlayback'

type SpotifyPlayerProps = {
  uri: string
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onError: () => void
  onEnded: () => void
}

type SpotifyView =
  | 'checking'
  | 'need-login'
  | 'need-premium'
  | 'need-loopback'
  | 'missing-client-id'
  | 'ready'
  | 'failed'

export function SpotifyPlayer({
  uri,
  startSec,
  endSec,
  playToken,
  paused,
  onError,
  onEnded,
}: SpotifyPlayerProps) {
  const [view, setView] = useState<SpotifyView>('checking')
  const [authError, setAuthError] = useState<string | null>(null)
  const playerRef = useRef<SpotifyPlayerHandle | null>(null)
  const pausedRef = useRef(paused)
  const onEndedRef = useRef(onEnded)
  const endedRef = useRef(false)
  const playbackGen = useRef(0)

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    let cancelled = false

    async function prepare() {
      const storedError = readSpotifyAuthError()
      if (storedError) {
        setAuthError(storedError)
        clearSpotifyAuthError()
      }

      if (!hasSpotifyClientId()) {
        setView('missing-client-id')
        return
      }

      if (!isSpotifyLoopbackHost() && isLocalHostName(window.location.hostname)) {
        setView('need-loopback')
        return
      }

      if (!hasSpotifyUserSession()) {
        setView('need-login')
        return
      }

      const product = await readSpotifyProduct()
      if (cancelled) {
        return
      }

      if (product === 'logged-out') {
        setView('need-login')
        return
      }

      if (product === 'not-premium') {
        setView('need-premium')
        return
      }

      try {
        const connected = await ensureSpotifyPlayer()
        if (cancelled) {
          return
        }

        playerRef.current = connected.player
        setView('ready')
      } catch {
        if (cancelled) {
          return
        }

        if (hadSpotifyAccountError()) {
          setView('need-premium')
          return
        }

        if (!hasSpotifyUserSession()) {
          setView('need-login')
          return
        }

        setView('failed')
        stopActivePlayback()
        onError()
      }
    }

    void prepare()
    return () => {
      cancelled = true
      pauseSpotifyPlayback()
    }
  }, [onError])

  useEffect(() => {
    if (view !== 'ready') {
      return
    }

    const player = playerRef.current
    if (!player) {
      return
    }

    const generation = playbackGen.current + 1
    playbackGen.current = generation
    let stopped = false
    let timer = 0
    endedRef.current = false

    function notifyEnded() {
      if (endedRef.current || stopped || playbackGen.current !== generation) {
        return
      }

      endedRef.current = true
      pauseSpotifyPlayback()
      onEndedRef.current()
    }

    async function playClip() {
      const connected = await ensureSpotifyPlayer()
      if (stopped || playbackGen.current !== generation) {
        return
      }

      playerRef.current = connected.player
      await connected.player.activateElement()
      const result = await startSpotifyTrack({
        deviceId: connected.deviceId,
        uri,
        positionMs: startSec * 1000,
      })
      if (stopped || playbackGen.current !== generation) {
        return
      }

      if (result === 'premium-required') {
        setView('need-premium')
        pauseSpotifyPlayback()
        return
      }

      if (result === 'unauthorized') {
        setView('need-login')
        pauseSpotifyPlayback()
        return
      }

      if (result === 'stale') {
        return
      }

      if (result !== 'ok') {
        setView('failed')
        stopActivePlayback()
        onError()
        return
      }

      if (pausedRef.current) {
        await connected.player.pause()
      }
    }

    function stopAtEnd() {
      const current = playerRef.current
      if (!current || endedRef.current) {
        return
      }

      void current.getCurrentState().then((state) => {
        if (!state || stopped || playbackGen.current !== generation || endedRef.current) {
          return
        }

        const reachedClipEnd = endSec !== undefined && state.position >= endSec * 1000
        const reachedTrackEnd =
          endSec === undefined && state.duration > 0 && state.position >= state.duration - 250

        if (reachedClipEnd || reachedTrackEnd) {
          notifyEnded()
        }
      })
    }

    void playClip()
    timer = window.setInterval(stopAtEnd, 100)

    return () => {
      stopped = true
      window.clearInterval(timer)
      bumpSpotifyPlaybackEpoch()
      pauseSpotifyPlayback()
    }
  }, [endSec, onError, playToken, startSec, uri, view])

  useEffect(() => {
    const player = playerRef.current
    if (!player || view !== 'ready') {
      return
    }

    if (paused) {
      void player.pause()
      return
    }

    if (endedRef.current) {
      return
    }

    void player.getCurrentState().then((state) => {
      if (!state) {
        return
      }

      if (endSec !== undefined && state.position >= endSec * 1000) {
        return
      }

      void player.resume()
    })
  }, [endSec, paused, view])

  if (view === 'checking') {
    return <p className="auth-stage-message">Подключаем Spotify…</p>
  }

  if (view === 'missing-client-id') {
    return <p className="auth-stage-message">Не задан VITE_SPOTIFY_CLIENT_ID.</p>
  }

  if (view === 'need-loopback') {
    return (
      <p className="auth-stage-message">Для входа в Spotify откройте приложение по адресу http://127.0.0.1:5173/</p>
    )
  }

  if (view === 'need-login') {
    return (
      <AuthReconnectPrompt
        message="Чтобы слушать трек, войдите в Spotify Premium."
        actionLabel="Войти в Spotify"
        error={authError}
        onAction={() => void startSpotifyLogin()}
      />
    )
  }

  if (view === 'need-premium') {
    return <p className="auth-stage-message">Для воспроизведения нужен Spotify Premium.</p>
  }

  if (view === 'failed') {
    return <p className="media-error">Не удалось открыть медиа</p>
  }

  return null
}

function isLocalHostName(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
}
