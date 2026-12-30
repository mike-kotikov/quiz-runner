import { parseDriveFileId } from '@/media/driveFile'
import { parseSpotifyTrack } from '@/media/spotifyTrack'

export type ResolvedMedia =
  | { type: 'youtube'; videoId: string; src: string }
  | { type: 'spotify'; trackId: string; uri: string; src: string }
  | { type: 'drive'; fileId: string; src: string }
  | { type: 'file'; src: string }

export function resolveMediaSrc(src: string): ResolvedMedia {
  const videoId = extractYoutubeId(src)
  if (videoId) {
    return { type: 'youtube', videoId, src }
  }

  const spotify = parseSpotifyTrack(src)
  if (spotify) {
    return { type: 'spotify', trackId: spotify.trackId, uri: spotify.uri, src }
  }

  const driveFileId = parseDriveFileId(src)
  if (driveFileId) {
    return { type: 'drive', fileId: driveFileId, src }
  }

  return { type: 'file', src }
}

function extractYoutubeId(src: string): string | null {
  try {
    const url = new URL(src)
    if (url.hostname === 'youtu.be') {
      return url.pathname.slice(1) || null
    }

    if (url.hostname.endsWith('youtube.com')) {
      if (url.pathname.startsWith('/embed/')) {
        return url.pathname.split('/')[2] ?? null
      }

      return url.searchParams.get('v')
    }
  } catch {
    return null
  }

  return null
}
