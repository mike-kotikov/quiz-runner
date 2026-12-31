import './ConfettiBurst.css'

const PIECE_COUNT = 18
const COLORS = ['#d6336c', '#1b7f74', '#2b8a57', '#e0a100', '#3d6fd8']

type ConfettiBurstProps = {
  active: boolean
}

export function ConfettiBurst({ active }: ConfettiBurstProps) {
  if (!active || prefersReducedMotion()) {
    return null
  }

  return (
    <div className="confetti-burst" aria-hidden="true">
      {Array.from({ length: PIECE_COUNT }, (_, index) => (
        <span
          key={index}
          className="confetti-piece"
          style={{
            left: `${8 + ((index * 17) % 84)}%`,
            background: COLORS[index % COLORS.length],
            animationDelay: `${(index % 6) * 40}ms`,
            animationDuration: `${900 + (index % 5) * 80}ms`,
          }}
        />
      ))}
    </div>
  )
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
