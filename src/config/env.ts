export type MediaEnv = {
  youtubeApiKey?: string
  spotifyClientId?: string
  googleClientId?: string
}

function readOptional(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

export const mediaEnv: MediaEnv = {
  youtubeApiKey: readOptional(import.meta.env.VITE_YOUTUBE_API_KEY),
  spotifyClientId: readOptional(import.meta.env.VITE_SPOTIFY_CLIENT_ID),
  googleClientId: readOptional(import.meta.env.VITE_GOOGLE_CLIENT_ID),
}

export function hasYoutubeApiKey(): boolean {
  return Boolean(mediaEnv.youtubeApiKey)
}

export function hasSpotifyClientId(): boolean {
  return Boolean(mediaEnv.spotifyClientId)
}

export function hasGoogleClientId(): boolean {
  return Boolean(mediaEnv.googleClientId)
}

// Keep configured keys in the production bundle until media players read them.
void mediaEnv.youtubeApiKey
void mediaEnv.spotifyClientId
void mediaEnv.googleClientId
