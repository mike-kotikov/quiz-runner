import type { Media } from '@/content/quizTypes'
import { MediaStage } from '@/media/MediaStage'
import './QuestionStage.css'

type QuestionStageProps = {
  text?: string
  media?: Media
  startSec: number
  endSec?: number
  playToken: number
  paused: boolean
}

export function QuestionStage({ text, media, startSec, endSec, playToken, paused }: QuestionStageProps) {
  return (
    <section className={media ? 'question-stage has-media' : 'question-stage'}>
      {media ? (
        <div className="question-media">
          <MediaStage
            media={media}
            startSec={startSec}
            endSec={endSec}
            playToken={playToken}
            paused={paused}
          />
        </div>
      ) : null}
      {text ? <p className="question-text">{text}</p> : null}
    </section>
  )
}
