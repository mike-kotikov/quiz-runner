import { useEffect, useState } from 'react'
import { FilePlayer } from '@/media/FilePlayer'
import {
  clearGoogleAuthError,
  clearGoogleDriveSession,
  hasGoogleClientId,
  loadGoogleIdentity,
  readGoogleAccessToken,
  readGoogleAuthError,
  requestGoogleDriveAccess,
  subscribeGoogleAuth,
} from '@/media/googleAuth'
import { downloadDriveFile } from '@/media/driveFile'
import { AuthReconnectPrompt } from '@/media/AuthReconnectPrompt'
import { stopActivePlayback } from '@/media/stopPlayback'

type DrivePlayerProps = {
  fileId: string
  kind: 'audio' | 'video'
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onError: () => void
  onEnded: () => void
}

type DriveView = 'checking' | 'missing-client-id' | 'need-login' | 'loading' | 'ready' | 'failed'

export function DrivePlayer({
  fileId,
  kind,
  startSec,
  endSec,
  playToken,
  paused,
  onError,
  onEnded,
}: DrivePlayerProps) {
  const [view, setView] = useState<DriveView>('checking')
  const [authError, setAuthError] = useState<string | null>(null)
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [authTick, setAuthTick] = useState(0)
  const [gisReady, setGisReady] = useState(false)

  useEffect(() => subscribeGoogleAuth(() => setAuthTick((value) => value + 1)), [])

  useEffect(() => {
    if (!hasGoogleClientId()) {
      return
    }

    let cancelled = false
    void loadGoogleIdentity().then((ready) => {
      if (!cancelled) {
        setGisReady(ready)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    async function prepare() {
      const storedError = readGoogleAuthError()
      if (storedError) {
        setAuthError(storedError)
        clearGoogleAuthError()
      }

      if (!hasGoogleClientId()) {
        setView('missing-client-id')
        return
      }

      const accessToken = readGoogleAccessToken()
      if (!accessToken) {
        setBlobUrl(null)
        setView('need-login')
        return
      }

      setView('loading')
      const result = await downloadDriveFile({ fileId, accessToken })
      if (cancelled) {
        return
      }

      if ('error' in result) {
        if (result.error === 'unauthorized') {
          clearGoogleDriveSession()
          setView('need-login')
          return
        }

        setView('failed')
        stopActivePlayback()
        onError()
        return
      }

      objectUrl = URL.createObjectURL(result.blob)
      setBlobUrl(objectUrl)
      setView('ready')
    }

    void prepare()
    return () => {
      cancelled = true
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [authTick, fileId, onError])

  async function reconnect() {
    const result = await requestGoogleDriveAccess()
    if (result !== 'ok') {
      setAuthError(readGoogleAuthError())
      clearGoogleAuthError()
    }
  }

  if (view === 'checking' || view === 'loading') {
    return <p className="auth-stage-message">Загружаем файл с Google Диска…</p>
  }

  if (view === 'missing-client-id') {
    return <p className="auth-stage-message">Не задан VITE_GOOGLE_CLIENT_ID.</p>
  }

  if (view === 'need-login') {
    return (
      <AuthReconnectPrompt
        message="Чтобы открыть файл, подключите Google Диск."
        actionLabel="Подключить Google Диск"
        error={authError}
        disabled={!gisReady}
        onAction={() => void reconnect()}
      />
    )
  }

  if (view === 'failed' || !blobUrl) {
    return <p className="media-error">Не удалось открыть медиа</p>
  }

  return (
    <FilePlayer
      src={blobUrl}
      kind={kind}
      startSec={startSec}
      endSec={endSec}
      playToken={playToken}
      paused={paused}
      onError={onError}
      onEnded={onEnded}
    />
  )
}
