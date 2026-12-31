type YoutubePlayer = {
  destroy: () => void
  pauseVideo: () => void
  playVideo: () => void
  stopVideo: () => void
  getCurrentTime: () => number
  getPlayerState: () => number
  loadVideoById: (options: {
    videoId: string
    startSeconds?: number
    endSeconds?: number
  }) => void
}

type YoutubePlayerOptions = {
  videoId: string
  playerVars?: Record<string, number | string>
  events?: {
    onReady?: (event: { target: YoutubePlayer }) => void
    onStateChange?: (event: { data: number; target: YoutubePlayer }) => void
    onError?: () => void
  }
}

type YoutubeNamespace = {
  Player: new (element: HTMLElement, options: YoutubePlayerOptions) => YoutubePlayer
  PlayerState: {
    ENDED: number
    PLAYING: number
    PAUSED: number
    BUFFERING: number
    CUED: number
  }
}

declare global {
  interface Window {
    YT?: YoutubeNamespace
    onYouTubeIframeAPIReady?: () => void
  }
}

let apiPromise: Promise<YoutubeNamespace> | null = null

export function loadYoutubeApi(): Promise<YoutubeNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT)
  }

  if (apiPromise) {
    return apiPromise
  }

  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      if (window.YT?.Player) {
        resolve(window.YT)
        return
      }
      reject(new Error('YouTube API не инициализировался'))
    }

    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => reject(new Error('Не удалось загрузить YouTube API'))
    document.head.append(script)
  })

  return apiPromise
}

export type { YoutubePlayer }
