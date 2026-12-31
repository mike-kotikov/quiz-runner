import type { PlayStep } from '@/quiz/buildPlaySteps'

export type PlayLocation =
  | { kind: 'start' }
  | { kind: 'question'; questionNumber: number }
  | { kind: 'answer'; questionNumber: number }
  | { kind: 'roundIntro'; roundNumber: number }
  | { kind: 'answersIntro'; roundNumber: number }
  | { kind: 'invalid' }

export function pathForPlayStep(quizId: string, step: PlayStep): string {
  if (step.kind === 'question') {
    return `/quiz/${quizId}/q/${step.questionNumber}`
  }

  if (step.kind === 'answer') {
    return `/quiz/${quizId}/q/${step.questionNumber}/answer`
  }

  if (step.kind === 'roundIntro') {
    return `/quiz/${quizId}/r/${step.roundNumber}`
  }

  return `/quiz/${quizId}/r/${step.roundNumber}/answers`
}

export function parsePlayPath(pathname: string, quizId: string): PlayLocation {
  const prefix = `/quiz/${quizId}`
  if (pathname === prefix || pathname === `${prefix}/`) {
    return { kind: 'start' }
  }

  if (!pathname.startsWith(`${prefix}/`)) {
    return { kind: 'invalid' }
  }

  const parts = pathname
    .slice(prefix.length + 1)
    .split('/')
    .filter(Boolean)

  if (parts[0] === 'q' && parts.length === 2) {
    const questionNumber = parsePositiveInt(parts[1])
    return questionNumber === null
      ? { kind: 'invalid' }
      : { kind: 'question', questionNumber }
  }

  if (parts[0] === 'q' && parts[2] === 'answer' && parts.length === 3) {
    const questionNumber = parsePositiveInt(parts[1])
    return questionNumber === null
      ? { kind: 'invalid' }
      : { kind: 'answer', questionNumber }
  }

  if (parts[0] === 'r' && parts.length === 2) {
    const roundNumber = parsePositiveInt(parts[1])
    return roundNumber === null
      ? { kind: 'invalid' }
      : { kind: 'roundIntro', roundNumber }
  }

  if (parts[0] === 'r' && parts[2] === 'answers' && parts.length === 3) {
    const roundNumber = parsePositiveInt(parts[1])
    return roundNumber === null
      ? { kind: 'invalid' }
      : { kind: 'answersIntro', roundNumber }
  }

  return { kind: 'invalid' }
}

export function findStepIndex(steps: readonly PlayStep[], location: PlayLocation): number | null {
  if (location.kind === 'start') {
    return steps.length > 0 ? 0 : null
  }

  if (location.kind === 'invalid') {
    return null
  }

  const index = steps.findIndex((step) => stepMatchesLocation(step, location))
  return index === -1 ? null : index
}

export function clampStepIndex(stepIndex: number, stepCount: number): number {
  if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= stepCount) {
    return 0
  }

  return stepIndex
}

function stepMatchesLocation(
  step: PlayStep,
  location: Exclude<PlayLocation, { kind: 'start' | 'invalid' }>,
): boolean {
  if (location.kind === 'roundIntro') {
    return step.kind === 'roundIntro' && step.roundNumber === location.roundNumber
  }

  if (location.kind === 'answersIntro') {
    return step.kind === 'answersIntro' && step.roundNumber === location.roundNumber
  }

  return step.kind === location.kind && step.questionNumber === location.questionNumber
}

function parsePositiveInt(value: string | undefined): number | null {
  if (!value || !/^[1-9]\d*$/.test(value)) {
    return null
  }

  return Number(value)
}
