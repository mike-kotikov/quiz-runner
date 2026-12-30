import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { Quiz } from '@/content/quizTypes'
import { clipDurationsFor, resolveDefaultClipDuration, resolveHideClipLadder } from '@/media/clipDurations'
import { clearSpotifyQuizResume, shouldResumeQuizAfterSpotify } from '@/media/spotifyAuth'
import { resolveClipWindow } from '@/media/useClipWindow'
import { buildPlaySteps, questionCount } from '@/quiz/buildPlaySteps'
import { actionFromKey } from '@/quiz/keyboard'
import { findStepIndex, parsePlayPath, pathForPlayStep } from '@/quiz/playPath'
import { clearPersistedQuizSession, useQuizSession } from '@/quiz/useQuizSession'
import { ChoiceGrid } from '@/screens/play/ChoiceGrid'
import { ConfirmLeaveDialog } from '@/screens/play/ConfirmLeaveDialog'
import { MediaControlPanel } from '@/screens/play/MediaControlPanel'
import { PlayControls } from '@/screens/play/PlayControls'
import { QuestionStage } from '@/screens/play/QuestionStage'
import { Button } from '@/ui/Button'
import './PlayScreen.css'

type PlayScreenProps = {
  quiz: Quiz
}

export function PlayScreen({ quiz }: PlayScreenProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [confirmLeave, setConfirmLeave] = useState(false)
  const steps = useMemo(() => buildPlaySteps(quiz), [quiz])
  const totalQuestions = questionCount(quiz)
  const playLocation = parsePlayPath(pathname, quiz.id)
  const urlStepIndex = findStepIndex(steps, playLocation)
  const resumeAfterSpotify = shouldResumeQuizAfterSpotify(quiz.id)
  const { session, advance, back, replay, chooseDuration, extend, choose } = useQuizSession(
    steps.length,
    () => {
      clearPersistedQuizSession(quiz.id)
      clearSpotifyQuizResume()
      navigate(`/quiz/${quiz.id}/end`)
    },
    {
      quizId: quiz.id,
      resume: resumeAfterSpotify,
      initialStepIndex:
        playLocation.kind === 'start' ? undefined : (urlStepIndex ?? 0),
    },
  )
  const step = steps[session.stepIndex] ?? steps[0]
  const question = step?.kind === 'answersIntro' ? undefined : step?.question
  const answer = question?.answer
  const correctChoiceText =
    answer?.mode === 'choices' ? answer.choices.find((choice) => choice.correct)?.text : undefined
  const stageText =
    step?.kind === 'answersIntro'
      ? `Ответы · раунд ${step.roundNumber}`
      : step?.kind === 'answer'
        ? (answer?.reveal.text ?? correctChoiceText)
        : question?.prompt.text
  const stageMedia =
    step?.kind === 'answer' ? answer?.reveal.media : step?.kind === 'question' ? question?.prompt.media : undefined
  const mediaDurations = stageMedia ? clipDurationsFor(stageMedia) : []
  const hideClipLadder =
    step && step.kind !== 'answersIntro'
      ? resolveHideClipLadder({ question: step.question, round: step.round })
      : false
  const durations = hideClipLadder ? [] : mediaDurations
  const durationKey = durations.join(',')
  const defaultDurationSec =
    stageMedia && step && !hideClipLadder
      ? resolveDefaultClipDuration(stageMedia, step.round, mediaDurations)
      : undefined
  const playbackKey = `${session.stepIndex}:${session.playToken}`
  const [pauseState, setPauseState] = useState({ key: playbackKey, paused: false })
  const paused = pauseState.key === playbackKey && pauseState.paused
  const answerPlaysToEnd =
    !hideClipLadder &&
    step?.kind === 'answer' &&
    stageMedia?.startSec !== undefined &&
    session.clipDurationSec === undefined
  const selectedDurationSec = hideClipLadder
    ? undefined
    : answerPlaysToEnd
      ? undefined
      : (session.clipDurationSec ?? defaultDurationSec)
  const clip = hideClipLadder
    ? resolveClipWindow({
        startSec: stageMedia?.startSec,
        endSec: stageMedia?.endSec,
      })
    : answerPlaysToEnd
      ? { startSec: stageMedia?.startSec ?? 0 }
      : resolveClipWindow({
          startSec: stageMedia?.startSec,
          endSec: stageMedia?.endSec,
          durationSec: selectedDurationSec ?? defaultDurationSec,
          clipFromEnd: step?.kind === 'question' && question?.clipFromEnd === true,
        })
  const selectedChoiceId = question ? session.selectedChoiceIds[question.id] : undefined
  const ladderDurationSec = hideClipLadder ? undefined : (session.clipDurationSec ?? defaultDurationSec)
  const canExtend =
    ladderDurationSec !== undefined && durations.indexOf(ladderDurationSec) + 1 < durations.length
  const showMediaPanel = mediaDurations.length > 0

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (confirmLeave) {
        return
      }

      const action = actionFromKey(event.key)
      if (!action) {
        return
      }

      event.preventDefault()
      if (action === 'advance') {
        advance()
      } else if (action === 'back') {
        back()
      } else if (action === 'replay') {
        replay()
      } else if (ladderDurationSec !== undefined) {
        const stepDurations = durationKey ? durationKey.split(',').map(Number) : []
        extend(stepDurations, ladderDurationSec)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [advance, back, confirmLeave, durationKey, extend, ladderDurationSec, replay])

  useEffect(() => {
    const currentStep = steps[session.stepIndex] ?? steps[0]
    if (!currentStep) {
      return
    }

    const nextPath = pathForPlayStep(quiz.id, currentStep)
    if (pathname !== nextPath) {
      navigate(nextPath, { replace: true })
    }
  }, [navigate, pathname, quiz.id, session.stepIndex, steps])

  if (!step) {
    return null
  }

  const heading =
    step.kind === 'answersIntro'
      ? step.round.title
      : `${step.round.title} · ${step.questionNumber}/${totalQuestions}${step.kind === 'answer' ? ' · Ответ' : ''}`

  return (
    <main className="play-screen">
      <header className="play-header">
        <div>
          <p>{quiz.title}</p>
          <h1>{heading}</h1>
        </div>
        <Button tone="ghost" className="play-home" onClick={() => setConfirmLeave(true)}>
          На главную
        </Button>
      </header>
      <QuestionStage
        text={stageText}
        media={stageMedia}
        startSec={clip.startSec}
        endSec={clip.endSec}
        playToken={session.playToken}
        paused={paused}
      />
      {showMediaPanel ? (
        <div className="media-panel-wrap">
          <MediaControlPanel
            paused={paused}
            durations={durations}
            selectedDurationSec={selectedDurationSec}
            onTogglePause={() => setPauseState({ key: playbackKey, paused: !paused })}
            onChooseDuration={chooseDuration}
          />
        </div>
      ) : null}
      {step.kind === 'question' && question?.answer.mode === 'choices' ? (
        <ChoiceGrid
          choices={question.answer.choices}
          selectedChoiceId={selectedChoiceId ?? null}
          onChoose={(choiceId) => choose(question.id, choiceId)}
        />
      ) : null}
      <PlayControls
        canExtend={canExtend}
        onBack={back}
        onExtend={() => {
          if (ladderDurationSec !== undefined) {
            extend(durations, ladderDurationSec)
          }
        }}
        onAdvance={advance}
      />
      {confirmLeave ? (
        <ConfirmLeaveDialog
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => {
            clearPersistedQuizSession(quiz.id)
            clearSpotifyQuizResume()
            navigate('/')
          }}
        />
      ) : null}
    </main>
  )
}
