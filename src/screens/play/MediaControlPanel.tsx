import { formatClipDuration } from '@/media/clipDurations'
import './MediaControlPanel.css'

type MediaControlPanelProps = {
  paused: boolean
  durations: readonly number[]
  selectedDurationSec?: number
  onTogglePause: () => void
  onChooseDuration: (durationSec: number) => void
}

export function MediaControlPanel({
  paused,
  durations,
  selectedDurationSec,
  onTogglePause,
  onChooseDuration,
}: MediaControlPanelProps) {
  const showLadder = durations.length > 0

  return (
    <div className={showLadder ? 'media-panel' : 'media-panel media-panel-solo'}>
      <button
        type="button"
        className="media-panel-play"
        aria-label={paused ? 'Продолжить' : 'Пауза'}
        onClick={onTogglePause}
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
      {showLadder ? (
        <div className="media-panel-durations">
          {durations.map((durationSec) => {
            const selected = durationSec === selectedDurationSec
            return (
              <button
                key={durationSec}
                type="button"
                className={
                  selected ? 'media-panel-duration media-panel-duration-selected' : 'media-panel-duration'
                }
                onClick={() => onChooseDuration(durationSec)}
              >
                {formatClipDuration(durationSec)}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.2v13.6L19.2 12 8 5.2z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 5h3.4v14H7V5zm6.6 0H17v14h-3.4V5z" />
    </svg>
  )
}
