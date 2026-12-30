import { useEffect, useRef } from 'react'
import { loadYoutubeApi, type YoutubePlayer as YoutubePlayerApi } from '@/media/youtubeApi'

type YoutubePlayerProps = {
  videoId: string
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
  onError: () => void
}

export function YoutubePlayer({
  videoId,
  startSec,
  endSec,
  playToken,
  paused,
  onError,
}: YoutubePlayerProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YoutubePlayerApi | null>(null)
  const pausedRef = useRef(paused)

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const player = playerRef.current
    if (!player) {
      return
    }

    if (paused) {
      player.pauseVideo()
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

    const mount = document.createElement('div')
    host.replaceChildren(mount)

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
            onError,
          },
        })
      })
      .catch(onError)

    return () => {
      destroyed = true
      playerRef.current = null
      try {
        player?.destroy()
      } catch {
        // YouTube already detached the iframe.
      }
      host.replaceChildren()
    }
  }, [videoId, startSec, endSec, playToken, onError])

  return <div className="youtube-host" ref={hostRef} />
}
