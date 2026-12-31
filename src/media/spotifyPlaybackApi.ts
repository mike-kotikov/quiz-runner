import { clearSpotifyUserSession, getSpotifyAccessToken } from '@/media/spotifyAuth'

export type SpotifyPlaybackState = {
  paused: boolean
  position: number
  duration: number
  track_window?: {
    current_track?: {
      uri?: string
    }
  }
}

export type SpotifyPlayerHandle = {
  connect: () => Promise<boolean>
  disconnect: () => void
  pause: () => Promise<void>
  resume: () => Promise<void>
  seek: (positionMs: number) => Promise<void>
  activateElement: () => Promise<void>
  getCurrentState: () => Promise<SpotifyPlaybackState | null>
  addListener: {
    (event: 'ready' | 'not_ready', callback: (payload: { device_id: string }) => void): boolean
    (event: 'player_state_changed', callback: (state: SpotifyPlaybackState | null) => void): boolean
    (event: 'autoplay_failed', callback: () => void): boolean
    (
      event: 'initialization_error' | 'authentication_error' | 'account_error' | 'playback_error',
      callback: (payload: { message: string }) => void,
    ): boolean
  }
  removeListener: (event: string) => boolean
}

type SpotifyNamespace = {
  Player: new (options: {
    name: string
    getOAuthToken: (callback: (token: string) => void) => void
    volume?: number
    enableMediaSession?: boolean
  }) => SpotifyPlayerHandle
}

declare global {
  interface Window {
    Spotify?: SpotifyNamespace
    onSpotifyWebPlaybackSDKReady?: () => void
  }
}

export type ConnectedSpotifyPlayer = {
  player: SpotifyPlayerHandle
  deviceId: string
}

let apiPromise: Promise<SpotifyNamespace> | null = null
let playerPromise: Promise<ConnectedSpotifyPlayer> | null = null
let connectedPlayer: ConnectedSpotifyPlayer | null = null
let accountError = false
let commandChain: Promise<void> = Promise.resolve()
let playbackEpoch = 0

export function bumpSpotifyPlaybackEpoch(): void {
  playbackEpoch += 1
}

function enqueueSpotifyCommand<T>(command: () => Promise<T>): Promise<T> {
  const run = commandChain.then(command, command)
  commandChain = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

export function loadSpotifyPlaybackSdk(): Promise<SpotifyNamespace> {
  if (window.Spotify?.Player) {
    return Promise.resolve(window.Spotify)
  }

  if (apiPromise) {
    return apiPromise
  }

  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onSpotifyWebPlaybackSDKReady
    window.onSpotifyWebPlaybackSDKReady = () => {
      previous?.()
      if (window.Spotify?.Player) {
        resolve(window.Spotify)
        return
      }

      reject(new Error('Spotify SDK не инициализировался'))
    }

    const script = document.createElement('script')
    script.src = 'https://sdk.scdn.co/spotify-player.js'
    script.async = true
    script.onerror = () => reject(new Error('Не удалось загрузить Spotify SDK'))
    document.head.append(script)
  })

  return apiPromise
}

export function hadSpotifyAccountError(): boolean {
  return accountError
}

export function disconnectSpotifyPlayer(): void {
  connectedPlayer?.player.disconnect()
  connectedPlayer = null
  playerPromise = null
  accountError = false
}

export function pauseSpotifyPlayback(): void {
  void enqueueSpotifyCommand(async () => {
    await connectedPlayer?.player.pause()
  })
}

export async function ensureSpotifyPlayer(): Promise<ConnectedSpotifyPlayer> {
  if (connectedPlayer) {
    return connectedPlayer
  }

  if (playerPromise) {
    return playerPromise
  }

  playerPromise = connectSpotifyPlayer().catch((error: unknown) => {
    playerPromise = null
    throw error
  })
  return playerPromise
}

export async function startSpotifyTrack({
  deviceId,
  uri,
  positionMs,
}: {
  deviceId: string
  uri: string
  positionMs: number
}): Promise<'ok' | 'premium-required' | 'unauthorized' | 'failed' | 'stale'> {
  return enqueueSpotifyCommand(async () => {
    const epoch = playbackEpoch
    const token = await getSpotifyAccessToken()
    if (!token) {
      return 'unauthorized'
    }

    if (epoch !== playbackEpoch) {
      await connectedPlayer?.player.pause()
      return 'stale'
    }

    for (let attempt = 0; attempt < 4; attempt += 1) {
      const response = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            uris: [uri],
            position_ms: Math.max(0, Math.round(positionMs)),
          }),
        },
      )

      if (response.ok || response.status === 204) {
        if (epoch !== playbackEpoch) {
          await connectedPlayer?.player.pause()
          return 'stale'
        }

        return 'ok'
      }

      if (response.status === 401) {
        return 'unauthorized'
      }

      if (response.status === 403) {
        return 'premium-required'
      }

      if (response.status !== 404 || attempt === 3) {
        return 'failed'
      }

      await wait(250)
    }

    return 'failed'
  })
}

export async function readSpotifyProduct(): Promise<'premium' | 'not-premium' | 'unknown' | 'logged-out'> {
  const token = await getSpotifyAccessToken()
  if (!token) {
    return 'logged-out'
  }

  const response = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${token}` },
  })

  if (response.status === 401) {
    clearSpotifyUserSession()
    return 'logged-out'
  }

  if (!response.ok) {
    return 'unknown'
  }

  const profile = (await response.json()) as { product?: string }
  if (!profile.product) {
    return 'unknown'
  }

  return profile.product === 'premium' ? 'premium' : 'not-premium'
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

async function connectSpotifyPlayer(): Promise<ConnectedSpotifyPlayer> {
  const spotify = await loadSpotifyPlaybackSdk()
  accountError = false

  const player = new spotify.Player({
    name: 'Квизы',
    enableMediaSession: false,
    getOAuthToken: (callback) => {
      void getSpotifyAccessToken().then((token) => {
        callback(token ?? '')
      })
    },
  })

  const ready = new Promise<ConnectedSpotifyPlayer>((resolve, reject) => {
    player.addListener('ready', ({ device_id }) => {
      const connected = { player, deviceId: device_id }
      connectedPlayer = connected
      resolve(connected)
    })
    player.addListener('account_error', () => {
      accountError = true
      reject(new Error('premium-required'))
    })
    player.addListener('authentication_error', () => {
      reject(new Error('unauthorized'))
    })
    player.addListener('initialization_error', () => {
      reject(new Error('initialization'))
    })
  })

  const connected = await player.connect()
  if (!connected) {
    player.disconnect()
    throw new Error('connect-failed')
  }

  return ready
}
