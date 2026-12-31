export type QuizSession = {
  stepIndex: number
  selectedChoiceIds: Record<string, string>
  clipDurationSec?: number
  playToken: number
}

export function createSession(): QuizSession {
  return {
    stepIndex: 0,
    selectedChoiceIds: {},
    playToken: 0,
  }
}

function moveTo(session: QuizSession, stepIndex: number): QuizSession {
  return {
    ...session,
    stepIndex,
    clipDurationSec: undefined,
    playToken: session.playToken + 1,
  }
}

export function advanceSession(
  session: QuizSession,
  stepCount: number,
): { kind: 'session'; session: QuizSession } | { kind: 'end' } {
  const nextIndex = session.stepIndex + 1
  if (nextIndex >= stepCount) {
    return { kind: 'end' }
  }

  return { kind: 'session', session: moveTo(session, nextIndex) }
}

export function goBack(session: QuizSession): QuizSession {
  if (session.stepIndex === 0) {
    return session
  }

  return moveTo(session, session.stepIndex - 1)
}

export function jumpToStep(session: QuizSession, stepIndex: number): QuizSession {
  if (session.stepIndex === stepIndex) {
    return session
  }

  return moveTo(session, stepIndex)
}

export function selectChoice(
  session: QuizSession,
  questionId: string,
  choiceId: string,
): QuizSession {
  return {
    ...session,
    selectedChoiceIds: { ...session.selectedChoiceIds, [questionId]: choiceId },
  }
}

export function replayMedia(session: QuizSession): QuizSession {
  return { ...session, playToken: session.playToken + 1 }
}

export function selectClipDuration(session: QuizSession, durationSec: number): QuizSession {
  return {
    ...session,
    clipDurationSec: durationSec,
    playToken: session.playToken + 1,
  }
}

export function extendClip(
  session: QuizSession,
  durations: readonly number[],
  currentDurationSec: number,
): QuizSession {
  const nextDuration = durations[durations.indexOf(currentDurationSec) + 1]
  if (nextDuration === undefined) {
    return session
  }

  return selectClipDuration(session, nextDuration)
}
