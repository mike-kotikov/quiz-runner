export const AUDIO_CLIP_DURATIONS_SEC = [1, 3, 5, 10, 15] as const
export const VIDEO_CLIP_DURATIONS_SEC = [5, 10, 30, 60] as const
export const CLIP_DURATION_OPTIONS_SEC = [1, 3, 5, 10, 15, 30, 60] as const

export type ClipDurationSec = (typeof CLIP_DURATION_OPTIONS_SEC)[number]
