import { useEffect, useRef } from 'react'

type FilePlayerProps = {
  src: string
  kind: 'audio' | 'video'
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onError: () => void
}

export function FilePlayer({ src, kind, startSec, endSec, playToken, paused, onError }: FilePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const element = kind === 'audio' ? audioRef.current : videoRef.current
    if (!element) {
      return
    }

    function stopAtEnd() {
      if (!element || endSec === undefined) {
        return
      }

      if (element.currentTime >= endSec) {
        element.pause()
      }
    }

    function startPlayback() {
      if (!element) {
        return
      }

      element.currentTime = startSec
      void element.play().catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'NotAllowedError') {
          return
        }
      })
    }

    element.addEventListener('loadedmetadata', startPlayback)
    element.addEventListener('timeupdate', stopAtEnd)
    if (element.readyState >= 1) {
      startPlayback()
    }

    return () => {
      element.pause()
      element.removeEventListener('loadedmetadata', startPlayback)
      element.removeEventListener('timeupdate', stopAtEnd)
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
