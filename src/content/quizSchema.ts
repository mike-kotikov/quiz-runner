import { z } from 'zod'
import { CLIP_DURATION_OPTIONS_SEC } from '@/content/clipDurationOptions'

export const MAX_TEXT_LENGTH = 10_000

const textSchema = z.string().max(MAX_TEXT_LENGTH)
const clipDurationSchema = z.union([
  z.literal(CLIP_DURATION_OPTIONS_SEC[0]),
  z.literal(CLIP_DURATION_OPTIONS_SEC[1]),
  z.literal(CLIP_DURATION_OPTIONS_SEC[2]),
  z.literal(CLIP_DURATION_OPTIONS_SEC[3]),
  z.literal(CLIP_DURATION_OPTIONS_SEC[4]),
  z.literal(CLIP_DURATION_OPTIONS_SEC[5]),
  z.literal(CLIP_DURATION_OPTIONS_SEC[6]),
])

const mediaSchema = z.object({
  src: textSchema.min(1),
  kind: z.enum(['image', 'audio', 'video']).optional(),
  startSec: z.number().nonnegative().optional(),
  endSec: z.number().nonnegative().optional(),
  clipDurationSec: clipDurationSchema.optional(),
})

const revealSchema = z.object({
  text: textSchema.optional(),
  media: mediaSchema.optional(),
})

const choiceSchema = z.object({
  id: textSchema.min(1),
  text: textSchema,
  correct: z.boolean(),
})

const questionSchema = z
  .object({
    id: textSchema.min(1),
    clipFromEnd: z.boolean().optional(),
    hideClipLadder: z.boolean().optional(),
    prompt: z.object({
      text: textSchema.optional(),
      media: mediaSchema.optional(),
    }),
    answer: z.discriminatedUnion('mode', [
      z.object({
        mode: z.literal('choices'),
        choices: z.array(choiceSchema).min(2).max(4),
        reveal: revealSchema,
      }),
      z.object({
        mode: z.literal('reveal'),
        reveal: revealSchema,
      }),
    ]),
  })
  .superRefine((question, ctx) => {
    if (question.answer.mode === 'reveal' && !question.answer.reveal.text && !question.answer.reveal.media) {
      ctx.addIssue({
        code: 'custom',
        message: 'У ответа нужен текст или медиа',
        path: ['answer', 'reveal'],
      })
    }

    if (question.answer.mode !== 'choices') {
      return
    }

    const correctCount = question.answer.choices.filter((choice) => choice.correct).length
    if (correctCount !== 1) {
      ctx.addIssue({
        code: 'custom',
        message: 'У choices должен быть ровно один верный вариант',
        path: ['answer', 'choices'],
      })
    }
  })

export const quizSchema = z.object({
  id: textSchema.min(1),
  title: textSchema.min(1),
  theme: textSchema.optional(),
  rounds: z
    .array(
      z.object({
        id: textSchema.min(1),
        title: textSchema.min(1),
        name: textSchema.min(1).optional(),
        sequence: z.enum(['paired', 'questionsFirst']).optional(),
        clipLadderSec: z.array(z.number().positive()).optional(),
        clipDurationSec: clipDurationSchema.optional(),
        hideClipLadder: z.boolean().optional(),
        questions: z.array(questionSchema).min(1),
      }),
    )
    .min(1),
})

export function findTooLongText(value: unknown, path = 'корень'): string | null {
  if (typeof value === 'string' && value.length > MAX_TEXT_LENGTH) {
    return `${path}: строка длиннее ${MAX_TEXT_LENGTH} символов`
  }

  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const nested = findTooLongText(item, `${path}[${index}]`)
      if (nested) {
        return nested
      }
    }
  }

  if (value && typeof value === 'object') {
    for (const [key, nestedValue] of Object.entries(value)) {
      const nested = findTooLongText(nestedValue, `${path}.${key}`)
      if (nested) {
        return nested
      }
    }
  }

  return null
}
