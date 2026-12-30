import type { Media, Question, Round } from '@/content/quizTypes'
import {
  AUDIO_CLIP_DURATIONS_SEC,
  VIDEO_CLIP_DURATIONS_SEC,
} from '@/content/clipDurationOptions'
import { mediaKind } from '@/media/mediaKind'

export {
  AUDIO_CLIP_DURATIONS_SEC,
  CLIP_DURATION_OPTIONS_SEC,
  VIDEO_CLIP_DURATIONS_SEC,
} from '@/content/clipDurationOptions'

export function clipDurationsFor(media: Media): readonly number[] {
  const kind = mediaKind(media)
  if (kind === 'audio') {
    return AUDIO_CLIP_DURATIONS_SEC
  }

  if (kind === 'video') {
    return VIDEO_CLIP_DURATIONS_SEC
  }

  return []
}

export function resolveDefaultClipDuration(
  media: Media,
  round: Round,
  durations: readonly number[],
): number | undefined {
  if (durations.length === 0) {
    return undefined
  }

  const candidate = media.clipDurationSec ?? round.clipDurationSec
  if (candidate !== undefined && durations.includes(candidate)) {
    return candidate
  }

  return durations[0]
}

export function resolveHideClipLadder({
  question,
  round,
}: {
  question?: Question
  round: Round
}): boolean {
  return question?.hideClipLadder ?? round.hideClipLadder ?? false
}

export function formatClipDuration(seconds: number): string {
  if (seconds === 60) {
    return '1 мин'
  }

  return `${seconds} с`
}
