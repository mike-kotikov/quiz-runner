import { useEffect, useRef } from 'react'
import { loadYoutubeApi, type YoutubePlayer as YoutubePlayerApi } from '@/media/youtubeApi'
import { clipWindowHasStarted, clipWindowReachedEnd } from '@/media/useClipWindow'

type YoutubePlayerProps = {
  videoId: string
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onError: () => void
  onEnded: () => void
}

const YOUTUBE_ENDED = 0

export function YoutubePlayer({
  videoId,
  startSec,
  endSec,
  playToken,
  paused,
  onError,
  onEnded,
}: YoutubePlayerProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YoutubePlayerApi | null>(null)
  const pausedRef = useRef(paused)
  const onEndedRef = useRef(onEnded)
  const endedRef = useRef(false)

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    onEndedRef.current = onEnded
  }, [onEnded])

  useEffect(() => {
    const player = playerRef.current
    if (!player) {
      return
    }

    if (paused) {
      player.pauseVideo()
      return
    }

    if (endedRef.current) {
      return
    }

    player.playVideo()
  }, [paused])

  useEffect(() => {
    const host = hostRef.current
    if (!host) {
      return
    }

    let destroyed = false
    let player: YoutubePlayerApi | null = null
    let timer = 0
    endedRef.current = false
    let clipStarted = false

    const mount = document.createElement('div')
    host.replaceChildren(mount)

    function notifyEnded() {
      if (endedRef.current || destroyed) {
        return
      }

      endedRef.current = true
      playerRef.current?.pauseVideo()
      onEndedRef.current()
    }

    function stopAtEnd() {
      const current = playerRef.current
      if (!current || destroyed || endedRef.current) {
        return
      }

      const positionSec = current.getCurrentTime()
      if (!clipStarted) {
        if (!clipWindowHasStarted(positionSec, startSec, endSec)) {
          return
        }

        clipStarted = true
      }

      if (current.getPlayerState() === YOUTUBE_ENDED) {
        notifyEnded()
        return
      }

      if (clipWindowReachedEnd(positionSec, endSec)) {
        notifyEnded()
      }
    }

    loadYoutubeApi()
      .then((youtube) => {
        if (destroyed) {
          return
        }

        player = new youtube.Player(mount, {
          videoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
          },
          events: {
            onReady: (event) => {
              playerRef.current = event.target
              event.target.loadVideoById(
                endSec === undefined
                  ? { videoId, startSeconds: startSec }
                  : { videoId, startSeconds: startSec, endSeconds: endSec },
              )
              if (pausedRef.current) {
                event.target.pauseVideo()
              }
            },
            onStateChange: (event) => {
              if (event.data === youtube.PlayerState.ENDED || event.data === YOUTUBE_ENDED) {
                notifyEnded()
              }
            },
            onError,
          },
        })
        timer = window.setInterval(stopAtEnd, 100)
      })
      .catch(onError)

    return () => {
      destroyed = true
      window.clearInterval(timer)
      playerRef.current = null
      try {
        player?.pauseVideo()
        player?.stopVideo()
        player?.destroy()
      } catch {
        // YouTube already detached the iframe.
      }
      host.replaceChildren()
    }
  }, [videoId, startSec, endSec, playToken, onError])

  return <div className="youtube-host" ref={hostRef} />
}
