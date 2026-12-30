export type QuizKeyAction =
  | 'advance'
  | 'back'
  | 'replay'
  | 'extendClip'
  | null

export function actionFromKey(key: string): QuizKeyAction {
  if (key === ' ' || key === 'ArrowRight') {
    return 'advance'
  }

  if (key === 'ArrowLeft') {
    return 'back'
  }

  if (key === 'Enter') {
    return 'replay'
  }

  if (key === 'ArrowUp') {
    return 'extendClip'
  }

  return null
}
