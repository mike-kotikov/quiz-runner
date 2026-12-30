import type { Choice } from '@/content/quizTypes'
import './ChoiceGrid.css'

type ChoiceGridProps = {
  choices: Choice[]
  selectedChoiceId: string | null
  onChoose: (choiceId: string) => void
}

export function ChoiceGrid({ choices, selectedChoiceId, onChoose }: ChoiceGridProps) {
  return (
    <div className={`choice-grid choice-grid-${choices.length}`}>
      {choices.map((choice) => {
        const selected = choice.id === selectedChoiceId

        return (
          <button
            key={choice.id}
            type="button"
            className={selected ? 'choice-tile choice-selected' : 'choice-tile choice-idle'}
            onClick={() => onChoose(choice.id)}
          >
            {choice.text}
          </button>
        )
      })}
    </div>
  )
}
