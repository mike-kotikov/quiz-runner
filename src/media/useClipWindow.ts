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
