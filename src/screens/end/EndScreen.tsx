import { useNavigate } from 'react-router'
import { Button } from '@/ui/Button'
import './EndScreen.css'

type EndScreenProps = {
  quizTitle: string
  quizId: string
}

export function EndScreen({ quizTitle, quizId }: EndScreenProps) {
  const navigate = useNavigate()

  return (
    <main className="end-screen">
      <h1>Конец квиза</h1>
      <p>{quizTitle}</p>
      <div className="end-actions">
        <Button onClick={() => navigate(`/quiz/${quizId}`)}>Сыграть ещё раз</Button>
        <Button tone="ghost" onClick={() => navigate('/')}>
          На стартовую
        </Button>
      </div>
    </main>
  )
}
