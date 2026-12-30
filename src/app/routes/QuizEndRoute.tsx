import { Link, useParams } from 'react-router'
import { findQuizById } from '@/content/loadQuizCatalog'
import { EndScreen } from '@/screens/end/EndScreen'

export function QuizEndRoute() {
  const { quizId } = useParams()
  const card = quizId ? findQuizById(quizId) : undefined

  if (!card || card.status !== 'ready') {
    return (
      <main className="missing-quiz">
        <h1>Квиз не найден</h1>
        <Link to="/">На стартовую</Link>
      </main>
    )
  }

  return <EndScreen quizTitle={card.quiz.title} quizId={card.quiz.id} />
}
