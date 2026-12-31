import { useState } from 'react'
import { Button } from '@/ui/Button'

const ADVANCE_LABELS = [
  'газ',
  'газуем',
  'полный вперед',
  'поехали',
  'похрюкали',
  'летс гоу',
  'йоу',
  'идем дальше',
  'полетели',
  'поехали',
  'поплыли',
  'делаем',
  'ещё что-нибудь?',
  'вайбим',
  'вращаем барабан',
  'шарашим',
  'ебашим',
  'стартуем!',
  'дудосим',
  'квизим',
  'гадаем',
  'ебём эту игру',
] as const

const QUESTION_ADVANCE_LABEL = 'Далее'

type PlayControlsProps = {
  showReplay: boolean
  stepKey: number
  randomizeLabel: boolean
  onBack: () => void
  onReplay: () => void
  onAdvance: () => void
}

function pickAdvanceLabel(randomizeLabel: boolean): string {
  if (!randomizeLabel) {
    return QUESTION_ADVANCE_LABEL
  }

  const index = Math.floor(Math.random() * ADVANCE_LABELS.length)
  return ADVANCE_LABELS[index] ?? ADVANCE_LABELS[0]
}

export function PlayControls({
  showReplay,
  stepKey,
  randomizeLabel,
  onBack,
  onReplay,
  onAdvance,
}: PlayControlsProps) {
  const [labelState, setLabelState] = useState(() => ({
    stepKey,
    randomizeLabel,
    label: pickAdvanceLabel(randomizeLabel),
  }))

  if (labelState.stepKey !== stepKey || labelState.randomizeLabel !== randomizeLabel) {
    setLabelState({
      stepKey,
      randomizeLabel,
      label: pickAdvanceLabel(randomizeLabel),
    })
  }

  const { label } = labelState

  return (
    <div className="play-controls">
      <Button tone="ghost" className="play-back" onClick={onBack}>
        Назад
      </Button>
      <div className="play-center">
        {showReplay ? (
          <Button tone="ghost" className="play-repeat" onClick={onReplay}>
            Повтор
          </Button>
        ) : null}
      </div>
      <Button className="play-advance" onClick={onAdvance}>
        <span className="play-advance-sizer" aria-hidden="true">
          {ADVANCE_LABELS.map((advanceLabel, index) => (
            <span key={`${advanceLabel}-${index}`}>{advanceLabel}</span>
          ))}
        </span>
        <span className="play-advance-label">{label}</span>
      </Button>
    </div>
  )
}
