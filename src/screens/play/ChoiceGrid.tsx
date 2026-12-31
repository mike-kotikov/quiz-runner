import type { Choice } from '@/content/quizTypes'
import './ChoiceGrid.css'

type ChoiceGridProps = {
  choices: Choice[]
  selectedChoiceId: string | null
  onChoose?: (choiceId: string) => void
  result?: boolean
}

export function ChoiceGrid({
  choices,
  selectedChoiceId,
  onChoose,
  result = false,
}: ChoiceGridProps) {
  return (
    <div className={`choice-grid choice-grid-${choices.length}`}>
      {choices.map((choice) => {
        const selected = choice.id === selectedChoiceId
        const className = result
          ? resultTileClass(choice, selected)
          : selected
            ? 'choice-tile choice-selected'
            : 'choice-tile choice-idle'

        return (
          <button
            key={choice.id}
            type="button"
            className={className}
            aria-disabled={result || undefined}
            onClick={() => {
              if (result) {
                return
              }

              onChoose?.(choice.id)
            }}
          >
            {choice.text}
          </button>
        )
      })}
    </div>
  )
}

function resultTileClass(choice: Choice, selected: boolean): string {
  if (choice.correct) {
    return 'choice-tile choice-correct'
  }

  if (selected) {
    return 'choice-tile choice-wrong'
  }

  return 'choice-tile choice-idle'
}
