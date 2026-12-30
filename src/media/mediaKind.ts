import type { Media, MediaKind } from '@/content/quizTypes'
import { resolveMediaSrc } from '@/media/resolveMediaSrc'

export function mediaKind(media: Media): MediaKind {
  if (media.kind) {
    return media.kind
  }

  const resolved = resolveMediaSrc(media.src)
  if (resolved.type === 'youtube') {
    return 'video'
  }

  if (resolved.type === 'spotify') {
    return 'audio'
  }

  if (resolved.type === 'drive') {
    return guessKind(media.src)
  }

  return guessKind(media.src)
}

function guessKind(src: string): MediaKind {
  if (/\.(png|jpe?g|gif|webp|svg)(\?|$)/i.test(src)) {
    return 'image'
  }

  if (/\.(mp3|ogg|wav|m4a)(\?|$)/i.test(src)) {
    return 'audio'
  }

  return 'video'
}
