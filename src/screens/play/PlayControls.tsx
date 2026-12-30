import { Button } from '@/ui/Button'

type PlayControlsProps = {
  canExtend: boolean
  onBack: () => void
  onExtend: () => void
  onAdvance: () => void
}

export function PlayControls({ canExtend, onBack, onExtend, onAdvance }: PlayControlsProps) {
  return (
    <div className="play-controls">
      <Button tone="ghost" className="play-back" onClick={onBack}>
        Назад
      </Button>
      <div className="play-center">
        {canExtend ? (
          <Button tone="ghost" className="play-repeat" onClick={onExtend}>
            Повтор
          </Button>
        ) : null}
      </div>
      <Button className="play-advance" onClick={onAdvance}>
        Дальше
      </Button>
    </div>
  )
}
