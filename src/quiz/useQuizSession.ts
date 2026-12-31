import { useCallback, useEffect, useState } from 'react'
import { clampStepIndex } from '@/quiz/playPath'
import {
  advanceSession,
  createSession,
  extendClip,
  goBack,
  jumpToStep,
  replayMedia,
  selectChoice,
  selectClipDuration,
  type QuizSession,
} from '@/quiz/session'

const SESSION_KEY_PREFIX = 'quiz-runner.play.'

export function useQuizSession(
  stepCount: number,
  onEnd: () => void,
  persist?: { quizId: string; resume: boolean; initialStepIndex?: number },
) {
  const persistKey = persist ? `${SESSION_KEY_PREFIX}${persist.quizId}` : undefined
  const [session, setSession] = useState<QuizSession>(() => {
    const persisted = persist?.resume ? readPersistedSession(persistKey) : null
    const base = persisted ?? createSession()
    const requestedIndex = persist?.initialStepIndex ?? (persist?.resume ? base.stepIndex : 0)

    return {
      ...base,
      stepIndex: clampStepIndex(requestedIndex, stepCount),
    }
  })

  useEffect(() => {
    if (!persistKey) {
      return
    }

    sessionStorage.setItem(persistKey, JSON.stringify(session))
  }, [persistKey, session])

  function advance() {
    const next = advanceSession(session, stepCount)
    if (next.kind === 'end') {
      onEnd()
      return
    }

    setSession(next.session)
  }

  function back() {
    setSession(goBack(session))
  }

  const jumpTo = useCallback(
    (stepIndex: number) => {
      setSession((current) => jumpToStep(current, clampStepIndex(stepIndex, stepCount)))
    },
    [stepCount],
  )

  function replay() {
    setSession(replayMedia(session))
  }

  function chooseDuration(durationSec: number) {
    setSession(selectClipDuration(session, durationSec))
  }

  function extend(durations: readonly number[], currentDurationSec: number) {
    setSession(extendClip(session, durations, currentDurationSec))
  }

  function choose(questionId: string, choiceId: string) {
    setSession(selectChoice(session, questionId, choiceId))
  }

  function restart() {
    setSession(createSession())
  }

  return { session, advance, back, replay, chooseDuration, extend, choose, jumpTo, restart }
}

export function clearPersistedQuizSession(quizId: string): void {
  sessionStorage.removeItem(`${SESSION_KEY_PREFIX}${quizId}`)
}

function readPersistedSession(persistKey: string | undefined): QuizSession | null {
  if (!persistKey) {
    return null
  }

  const raw = sessionStorage.getItem(persistKey)
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isQuizSession(parsed)) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

function isQuizSession(value: unknown): value is QuizSession {
  if (!value || typeof value !== 'object') {
    return false
  }

  const session = value as Partial<QuizSession>
  return (
    typeof session.stepIndex === 'number' &&
    typeof session.playToken === 'number' &&
    Boolean(session.selectedChoiceIds) &&
    typeof session.selectedChoiceIds === 'object'
  )
}
