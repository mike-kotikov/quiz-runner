import { bumpSpotifyPlaybackEpoch, pauseSpotifyPlayback } from '@/media/spotifyPlaybackApi'

export function stopActivePlayback(): void {
  bumpSpotifyPlaybackEpoch()
  pauseSpotifyPlayback()

  for (const node of document.querySelectorAll('audio, video')) {
    if (node instanceof HTMLMediaElement) {
      node.pause()
    }
  }
}
