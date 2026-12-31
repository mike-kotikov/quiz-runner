import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { Quiz } from '@/content/quizTypes'
import { clipDurationsFor, resolveDefaultClipDuration, resolveHideClipLadder } from '@/media/clipDurations'
import { mediaKind } from '@/media/mediaKind'
import { clearSpotifyQuizResume, shouldResumeQuizAfterSpotify } from '@/media/spotifyAuth'
import { stopActivePlayback } from '@/media/stopPlayback'
import { resolveClipWindow } from '@/media/useClipWindow'
import { buildPlaySteps, isIntroPlayStep, questionCount } from '@/quiz/buildPlaySteps'
import { actionFromKey } from '@/quiz/keyboard'
import { findStepIndex, parsePlayPath, pathForPlayStep } from '@/quiz/playPath'
import { clearPersistedQuizSession, useQuizSession } from '@/quiz/useQuizSession'
import { ChoiceGrid } from '@/screens/play/ChoiceGrid'
import { ConfettiBurst } from '@/screens/play/ConfettiBurst'
import { ConfirmLeaveDialog } from '@/screens/play/ConfirmLeaveDialog'
import { MediaControlPanel } from '@/screens/play/MediaControlPanel'
import { PlayControls } from '@/screens/play/PlayControls'
import { QuestionStage } from '@/screens/play/QuestionStage'
import { RoundIntroStage } from '@/screens/play/RoundIntroStage'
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
  const { session, advance, back, replay, chooseDuration, extend, choose, jumpTo } = useQuizSession(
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
  const question = step && !isIntroPlayStep(step) ? step.question : undefined
  const answer = question?.answer
  const choicesAnswer = step?.kind === 'answer' && answer?.mode === 'choices'
  const stageText =
    step?.kind === 'answer'
      ? choicesAnswer
        ? question?.prompt.text
        : answer?.reveal.text
      : question?.prompt.text
  const stageMedia =
    step?.kind === 'answer'
      ? choicesAnswer
        ? (answer.reveal.media ?? question?.prompt.media)
        : answer?.reveal.media
      : step?.kind === 'question'
        ? question?.prompt.media
        : undefined
  const choicesAnswerUsesQuestionMedia =
    choicesAnswer && answer.reveal.media === undefined && question?.prompt.media !== undefined
  const mediaDurations = stageMedia ? clipDurationsFor(stageMedia) : []
  const hideClipLadder =
    step && !isIntroPlayStep(step)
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
  const [endedState, setEndedState] = useState({ key: playbackKey, ended: false })
  const clipEnded = endedState.key === playbackKey && endedState.ended
  const paused = clipEnded || (pauseState.key === playbackKey && pauseState.paused)
  const playableMedia =
    stageMedia !== undefined && (mediaKind(stageMedia) === 'audio' || mediaKind(stageMedia) === 'video')
  const answerPlaysToEnd =
    !hideClipLadder &&
    step?.kind === 'answer' &&
    session.clipDurationSec === undefined &&
    (stageMedia?.startSec !== undefined || choicesAnswerUsesQuestionMedia)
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
  const selectedChoice =
    answer?.mode === 'choices'
      ? answer.choices.find((choice) => choice.id === selectedChoiceId)
      : undefined
  const showChoiceConfetti = Boolean(choicesAnswer && selectedChoice?.correct)
  const ladderDurationSec = hideClipLadder ? undefined : (session.clipDurationSec ?? defaultDurationSec)
  const showMediaPanel = mediaDurations.length > 0
  const lastUrlPathnameRef = useRef<string | null>(null)
  const lastSessionStepRef = useRef<number | null>(null)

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
        stopActivePlayback()
        advance()
      } else if (action === 'back') {
        stopActivePlayback()
        back()
      } else if (action === 'replay') {
        stopActivePlayback()
        replay()
      } else if (ladderDurationSec !== undefined) {
        const stepDurations = durationKey ? durationKey.split(',').map(Number) : []
        stopActivePlayback()
        extend(stepDurations, ladderDurationSec)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [advance, back, confirmLeave, durationKey, extend, ladderDurationSec, replay])

  useEffect(() => {
    return () => {
      stopActivePlayback()
    }
  }, [])

  useEffect(() => {
    const pathChanged = lastUrlPathnameRef.current !== pathname
    lastUrlPathnameRef.current = pathname
    if (!pathChanged) {
      return
    }

    const nextLocation = parsePlayPath(pathname, quiz.id)
    const nextStepIndex = findStepIndex(steps, nextLocation)

    if (nextStepIndex === null) {
      const currentStep = steps[session.stepIndex] ?? steps[0]
      if (!currentStep) {
        return
      }

      const nextPath = pathForPlayStep(quiz.id, currentStep)
      if (pathname !== nextPath) {
        navigate(nextPath, { replace: true })
      }
      return
    }

    if (nextStepIndex !== session.stepIndex) {
      stopActivePlayback()
      jumpTo(nextStepIndex)
      return
    }

    if (nextLocation.kind === 'start') {
      const currentStep = steps[session.stepIndex] ?? steps[0]
      if (!currentStep) {
        return
      }

      const nextPath = pathForPlayStep(quiz.id, currentStep)
      if (pathname !== nextPath) {
        navigate(nextPath, { replace: true })
      }
    }
  }, [jumpTo, navigate, pathname, quiz.id, session.stepIndex, steps])

  useEffect(() => {
    const currentStep = steps[session.stepIndex] ?? steps[0]
    if (!currentStep) {
      return
    }

    if (isIntroPlayStep(currentStep)) {
      stopActivePlayback()
    }

    const sessionStepChanged =
      lastSessionStepRef.current === null || lastSessionStepRef.current !== session.stepIndex
    lastSessionStepRef.current = session.stepIndex
    if (!sessionStepChanged) {
      return
    }

    const nextPath = pathForPlayStep(quiz.id, currentStep)
    if (pathname === nextPath) {
      return
    }

    const currentLocation = parsePlayPath(pathname, quiz.id)
    const replace = currentLocation.kind === 'start' || currentLocation.kind === 'invalid'
    navigate(nextPath, { replace })
  }, [navigate, pathname, quiz.id, session.stepIndex, steps])

  if (!step) {
    return null
  }

  const heading = isIntroPlayStep(step)
    ? undefined
    : `${step.round.title} · ${step.questionNumber}/${totalQuestions}${step.kind === 'answer' ? ' · Ответ' : ''}`
  const introTitle =
    step.kind === 'roundIntro'
      ? `Раунд ${step.roundNumber}`
      : step.kind === 'answersIntro'
        ? `Ответы · раунд ${step.roundNumber}`
        : undefined

  return (
    <main className="play-screen">
      <ConfettiBurst key={`${question?.id ?? 'none'}:${session.stepIndex}`} active={showChoiceConfetti} />
      <header className="play-header">
        <div>
          <p>{quiz.title}</p>
          {heading ? <h1>{heading}</h1> : null}
        </div>
        <Button tone="ghost" className="play-home" onClick={() => setConfirmLeave(true)}>
          На главную
        </Button>
      </header>
      {introTitle ? (
        <RoundIntroStage
          title={introTitle}
          name={step.kind === 'roundIntro' ? step.round.name : undefined}
        />
      ) : (
        <QuestionStage
          text={stageText}
          media={stageMedia}
          startSec={clip.startSec}
          endSec={clip.endSec}
          playToken={session.playToken}
          paused={paused}
          onEnded={() => {
            setEndedState({ key: playbackKey, ended: true })
            setPauseState({ key: playbackKey, paused: true })
          }}
        />
      )}
      {showMediaPanel ? (
        <div className="media-panel-wrap">
          <MediaControlPanel
            paused={paused}
            durations={durations}
            selectedDurationSec={selectedDurationSec}
            onTogglePause={() => {
              if (clipEnded) {
                stopActivePlayback()
                replay()
                return
              }

              setPauseState({ key: playbackKey, paused: !paused })
            }}
            onChooseDuration={(durationSec) => {
              stopActivePlayback()
              chooseDuration(durationSec)
            }}
          />
        </div>
      ) : null}
      {(step.kind === 'question' || choicesAnswer) && question?.answer.mode === 'choices' ? (
        <ChoiceGrid
          choices={question.answer.choices}
          selectedChoiceId={selectedChoiceId ?? null}
          result={choicesAnswer}
          onChoose={
            step.kind === 'question' ? (choiceId) => choose(question.id, choiceId) : undefined
          }
        />
      ) : null}
      <PlayControls
        showReplay={playableMedia}
        stepKey={session.stepIndex}
        randomizeLabel={step.kind === 'answer'}
        onBack={() => {
          stopActivePlayback()
          back()
        }}
        onReplay={() => {
          stopActivePlayback()
          replay()
        }}
        onAdvance={() => {
          stopActivePlayback()
          advance()
        }}
      />
      {confirmLeave ? (
        <ConfirmLeaveDialog
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => {
            stopActivePlayback()
            clearPersistedQuizSession(quiz.id)
            clearSpotifyQuizResume()
            navigate('/')
          }}
        />
      ) : null}
    </main>
  )
}
