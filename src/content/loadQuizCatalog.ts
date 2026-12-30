import type { QuizCardModel } from '@/content/catalogTypes'
import { findTooLongText, quizSchema } from '@/content/quizSchema'

const rawQuizFiles = import.meta.glob('../../quizzes/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function fileNameFromPath(filePath: string): string {
  return filePath.split('/').at(-1) ?? filePath
}

function titleFromUnknown(value: unknown, fileName: string): string {
  if (value && typeof value === 'object' && 'title' in value && typeof value.title === 'string') {
    return value.title
  }

  return fileName
}

export function loadQuizCatalog(): QuizCardModel[] {
  return Object.entries(rawQuizFiles)
    .map(([filePath, raw]) => {
      const fileName = fileNameFromPath(filePath)

      try {
        const parsed: unknown = JSON.parse(raw)
        const tooLong = findTooLongText(parsed)
        if (tooLong) {
          return {
            status: 'invalid' as const,
            fileName,
            title: titleFromUnknown(parsed, fileName),
            error: tooLong,
          }
        }

        const result = quizSchema.safeParse(parsed)
        if (!result.success) {
          return {
            status: 'invalid' as const,
            fileName,
            title: titleFromUnknown(parsed, fileName),
            error: 'Конфиг не прошёл проверку схемы',
          }
        }

        return {
          status: 'ready' as const,
          fileName,
          quiz: result.data,
        }
      } catch {
        return {
          status: 'invalid' as const,
          fileName,
          title: fileName,
          error: 'Файл не является корректным JSON',
        }
      }
    })
    .sort((left, right) => left.fileName.localeCompare(right.fileName, 'ru'))
}

export function findQuizById(quizId: string) {
  return loadQuizCatalog().find(
    (card) => card.status === 'ready' && card.quiz.id === quizId,
  )
}
