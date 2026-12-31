import { useCallback, useState } from 'react'
import type { Media } from '@/content/quizTypes'
import { DrivePlayer } from '@/media/DrivePlayer'
import { FilePlayer } from '@/media/FilePlayer'
import { ImageView } from '@/media/ImageView'
import { mediaKind } from '@/media/mediaKind'
import { resolveMediaSrc } from '@/media/resolveMediaSrc'
import { SpotifyPlayer } from '@/media/SpotifyPlayer'
import { stopActivePlayback } from '@/media/stopPlayback'
import { YoutubePlayer } from '@/media/YoutubePlayer'
import './MediaStage.css'

type MediaStageProps = {
  media: Media
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onEnded: () => void
}

export function MediaStage({ media, startSec, endSec, playToken, paused, onEnded }: MediaStageProps) {
  const mediaKey = `${media.src}:${playToken}`
  const [failureKey, setFailureKey] = useState<string | null>(null)
  const failed = failureKey === mediaKey
  const reportError = useCallback(() => {
    stopActivePlayback()
    setFailureKey(mediaKey)
  }, [mediaKey])
  const resolved = resolveMediaSrc(media.src)
  const kind = mediaKind(media)

  if (failed) {
    return <p className="media-error">Не удалось открыть медиа: {media.src}</p>
  }

  if (resolved.type === 'youtube') {
    return (
      <YoutubePlayer
        videoId={resolved.videoId}
        startSec={startSec}
        endSec={endSec}
        playToken={playToken}
        paused={paused}
        onError={reportError}
        onEnded={onEnded}
      />
    )
  }

  if (resolved.type === 'spotify') {
    return (
      <SpotifyPlayer
        uri={resolved.uri}
        startSec={startSec}
        endSec={endSec}
        playToken={playToken}
        paused={paused}
        onError={reportError}
        onEnded={onEnded}
      />
    )
  }

  if (resolved.type === 'drive') {
    if (kind === 'image') {
      return <ImageView src={media.src} alt="" onError={reportError} />
    }

    return (
      <DrivePlayer
        fileId={resolved.fileId}
        kind={kind}
        startSec={startSec}
        endSec={endSec}
        playToken={playToken}
        paused={paused}
        onError={reportError}
        onEnded={onEnded}
      />
    )
  }

  if (kind === 'image') {
    return <ImageView src={media.src} alt="" onError={reportError} />
  }

  return (
    <FilePlayer
      src={media.src}
      kind={kind}
      startSec={startSec}
      endSec={endSec}
      playToken={playToken}
      paused={paused}
      onError={reportError}
      onEnded={onEnded}
    />
  )
}
