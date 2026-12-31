import type { Question, Quiz, Round } from '@/content/quizTypes'

export type PlayQuestion = {
  round: Round
  question: Question
  questionNumber: number
  roundNumber: number
}

export type PlayStep =
  | ({ kind: 'question' } & PlayQuestion)
  | ({ kind: 'answer' } & PlayQuestion)
  | { kind: 'roundIntro'; round: Round; roundNumber: number }
  | { kind: 'answersIntro'; round: Round; roundNumber: number }

export function isIntroPlayStep(
  step: PlayStep | undefined,
): step is Extract<PlayStep, { kind: 'roundIntro' | 'answersIntro' }> {
  return step?.kind === 'roundIntro' || step?.kind === 'answersIntro'
}

export function buildPlaySteps(quiz: Quiz): PlayStep[] {
  const steps: PlayStep[] = []
  let questionNumber = 0

  quiz.rounds.forEach((round, roundIndex) => {
    const roundNumber = roundIndex + 1
    const questions = round.questions.map((question) => {
      questionNumber += 1
      return { round, question, questionNumber, roundNumber }
    })

    steps.push({ kind: 'roundIntro', round, roundNumber })

    if (round.sequence === 'questionsFirst') {
      questions.forEach((item) => steps.push({ kind: 'question', ...item }))
      steps.push({ kind: 'answersIntro', round, roundNumber })
      questions.forEach((item) => steps.push({ kind: 'answer', ...item }))
      return
    }

    questions.forEach((item) => {
      steps.push({ kind: 'question', ...item })
      steps.push({ kind: 'answer', ...item })
    })
  })

  return steps
}

export function questionCount(quiz: Quiz): number {
  return quiz.rounds.reduce((count, round) => count + round.questions.length, 0)
}
