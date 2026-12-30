import type { Quiz } from '@/content/quizTypes'

export type ReadyQuizCard = {
  status: 'ready'
  fileName: string
  quiz: Quiz
}

export type InvalidQuizCard = {
  status: 'invalid'
  fileName: string
  title: string
  error: string
}

export type QuizCardModel = ReadyQuizCard | InvalidQuizCard
