const SPOTIFY_TRACK_ID = /^[A-Za-z0-9]{22}$/

export type SpotifyTrackRef = {
  trackId: string
  uri: string
}

export function parseSpotifyTrack(src: string): SpotifyTrackRef | null {
  const trimmed = src.trim()
  const uriMatch = /^spotify:track:([A-Za-z0-9]{22})$/.exec(trimmed)
  if (uriMatch?.[1]) {
    return toTrackRef(uriMatch[1])
  }

  try {
    const url = new URL(trimmed)
    if (url.hostname !== 'open.spotify.com' && url.hostname !== 'play.spotify.com') {
      return null
    }

    const parts = url.pathname.split('/').filter(Boolean)
    const trackIndex = parts.lastIndexOf('track')
    const trackId = trackIndex >= 0 ? parts[trackIndex + 1] : undefined
    if (!trackId || !SPOTIFY_TRACK_ID.test(trackId)) {
      return null
    }

    return toTrackRef(trackId)
  } catch {
    return null
  }
}

function toTrackRef(trackId: string): SpotifyTrackRef {
  return {
    trackId,
    uri: `spotify:track:${trackId}`,
  }
}
