import { Link } from 'react-router'
import type { QuizCardModel } from '@/content/catalogTypes'
import './QuizCard.css'

type QuizCardProps = {
  card: QuizCardModel
}

function formatRoundCount(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) {
    return `${count} раунд`
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} раунда`
  }

  return `${count} раундов`
}

export function QuizCard({ card }: QuizCardProps) {
  if (card.status === 'invalid') {
    return (
      <article className="quiz-card quiz-card-invalid">
        <h2>{card.title}</h2>
        <p>{card.error}</p>
      </article>
    )
  }

  return (
    <Link className="quiz-card" to={`/quiz/${card.quiz.id}`}>
      <h2>{card.quiz.title}</h2>
      <p>{formatRoundCount(card.quiz.rounds.length)}</p>
    </Link>
  )
}
