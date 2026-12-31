export type MediaKind = 'image' | 'audio' | 'video'

export type Media = {
  src: string
  kind?: MediaKind
  startSec?: number
  endSec?: number
  clipDurationSec?: number
}

export type Choice = {
  id: string
  text: string
  correct: boolean
}

export type Reveal = {
  text?: string
  media?: Media
}

export type Question = {
  id: string
  clipFromEnd?: boolean
  hideClipLadder?: boolean
  prompt: {
    text?: string
    media?: Media
  }
  answer:
    | {
        mode: 'choices'
        choices: Choice[]
        reveal: Reveal
      }
    | {
        mode: 'reveal'
        reveal: Reveal
      }
}

export type RoundSequence = 'paired' | 'questionsFirst'

export type Round = {
  id: string
  title: string
  name?: string
  sequence?: RoundSequence
  clipLadderSec?: number[]
  clipDurationSec?: number
  hideClipLadder?: boolean
  questions: Question[]
}

export type Quiz = {
  id: string
  title: string
  theme?: string
  rounds: Round[]
}
