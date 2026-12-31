import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { findQuizById } from '@/content/loadQuizCatalog'
import { PlayScreen } from '@/screens/play/PlayScreen'

export function QuizRoute() {
  const { quizId } = useParams()
  const card = useMemo(() => (quizId ? findQuizById(quizId) : undefined), [quizId])

  if (!card || card.status !== 'ready') {
    return (
      <main className="missing-quiz">
        <h1>Квиз не найден</h1>
        <Link to="/">На стартовую</Link>
      </main>
    )
  }

  return <PlayScreen key={card.quiz.id} quiz={card.quiz} />
}
