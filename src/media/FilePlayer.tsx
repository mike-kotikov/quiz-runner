import { useEffect, useRef } from 'react'

type FilePlayerProps = {
  src: string
  kind: 'audio' | 'video'
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onError: () => void
  onEnded: () => void
}

export function FilePlayer({
  src,
  kind,
  startSec,
  endSec,
  playToken,
  paused,
  onError,
  onEnded,
}: FilePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const onEndedRef = useRef(onEnded)
  const endedRef = useRef(false)

  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    const element = kind === 'audio' ? audioRef.current : videoRef.current
    if (!element) {
      return
    }

    endedRef.current = false

    function notifyEnded() {
      if (endedRef.current) {
        return
      }

      endedRef.current = true
      element?.pause()
      onEndedRef.current()
    }

    function stopAtEnd() {
      if (!element) {
        return
      }

      if (endSec !== undefined && element.currentTime >= endSec) {
        notifyEnded()
        return
      }

      if (element.ended) {
        notifyEnded()
      }
    }

    function startPlayback() {
      if (!element) {
        return
      }

      endedRef.current = false
      element.currentTime = startSec
      void element.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          return
        }
      })
    }

    element.addEventListener('loadedmetadata', startPlayback)
    element.addEventListener('timeupdate', stopAtEnd)
    element.addEventListener('ended', notifyEnded)
    if (element.readyState >= 1) {
      startPlayback()
    }

    return () => {
      element.pause()
      element.removeEventListener('loadedmetadata', startPlayback)
      element.removeEventListener('timeupdate', stopAtEnd)
      element.removeEventListener('ended', notifyEnded)
    }
  }, [src, kind, startSec, endSec, playToken, onError])

  useEffect(() => {
    const element = kind === 'audio' ? audioRef.current : videoRef.current
    if (!element) {
      return
    }

    if (paused) {
      element.pause()
      return
    }

    if (endedRef.current) {
      return
    }

    if (element.readyState >= 1 && element.paused) {
      void element.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          return
        }
      })
    }
  }, [kind, paused])

  if (kind === 'audio') {
    return <audio ref={audioRef} src={src} onError={onError} />
  }

  return <video ref={videoRef} src={src} onError={onError} playsInline />
}
