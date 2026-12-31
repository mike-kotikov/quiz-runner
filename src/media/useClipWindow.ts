export type ClipWindow = {
  startSec: number
  endSec?: number
}

export function resolveClipWindow({
  startSec,
  endSec,
  durationSec,
  clipFromEnd = false,
}: {
  startSec?: number
  endSec?: number
  durationSec?: number
  clipFromEnd?: boolean
}): ClipWindow {
  const reverseAnchor = clipFromEnd ? (endSec ?? startSec) : undefined

  if (reverseAnchor !== undefined && durationSec !== undefined) {
    return {
      startSec: Math.max(0, reverseAnchor - durationSec),
      endSec: reverseAnchor,
    }
  }

  const windowStart = startSec ?? 0
  const durationEnd = durationSec === undefined ? undefined : windowStart + durationSec

  if (durationEnd !== undefined && endSec !== undefined) {
    return { startSec: windowStart, endSec: Math.min(durationEnd, endSec) }
  }

  if (durationEnd !== undefined) {
    return { startSec: windowStart, endSec: durationEnd }
  }

  if (endSec !== undefined) {
    return { startSec: windowStart, endSec }
  }

  return { startSec: windowStart }
}

const CLIP_START_TOLERANCE_SEC = 0.35
const CLIP_START_WINDOW_SEC = 1.5

export function clipWindowHasStarted(
  positionSec: number,
  startSec: number,
  endSec?: number,
): boolean {
  if (positionSec + CLIP_START_TOLERANCE_SEC < startSec) {
    return false
  }

  if (positionSec <= startSec + CLIP_START_WINDOW_SEC) {
    return true
  }

  return endSec !== undefined && positionSec < endSec
}

export function clipWindowReachedEnd(
  positionSec: number,
  endSec?: number,
  durationSec?: number,
): boolean {
  if (endSec !== undefined) {
    return positionSec >= endSec
  }

  return durationSec !== undefined && durationSec > 0 && positionSec >= durationSec - 0.25
}
