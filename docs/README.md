# Новогодние квизы — документация

Индекс документов проекта. Статусы: **draft** · **decided** · **proposed** · **not started**.

## Порядок чтения для нового чата

1. **Этот README** — карта.
2. **[workflow.md](./workflow.md)** — фазы, DoD, трек «Общая платформа» vs квизы, как продолжить.
3. **[status.md](./status.md)** — где мы сейчас + «Следующий шаг».
4. **Чеклист** в доке нужной фазы / квиза (шапка файла) — первый незакрытый `[ ]`.
5. При решениях: [decisions.md](./decisions.md) · открытое: [open-questions.md](./open-questions.md).

**Правило:** чеклист и `status.md` обновляются **сразу по ходу** обсуждения, не пачкой в конце. То же для `decisions.md` после каждого решения пользователя.

## Обзор и процесс

| Документ | Назначение | Статус |
|----------|------------|--------|
| [workflow.md](./workflow.md) | Сквозной воркфлоу 0 → деплой → вечер | draft (процесс decided) |
| [status.md](./status.md) | Таблица прогресса | living |
| [00-project-overview.md](./00-project-overview.md) | Цели, ограничения, аудитория | draft (ключевое decided) |
| [decisions.md](./decisions.md) | Журнал решений | living |
| [open-questions.md](./open-questions.md) | Открытые вопросы | draft (1–6, A, B, C, E closed; D active) |

## Квизы

| Документ | Квиз | Статус |
|----------|------|--------|
| [quizzes/01-guess-the-melody.md](./quizzes/01-guess-the-melody.md) | Угадай мелодию | draft · в игре все 70 approved |
| [quizzes/02-memes.md](./quizzes/02-memes.md) | Мемы | draft · content approved 7–8/раунд |
| [quizzes/03-logic-erudition.md](./quizzes/03-logic-erudition.md) | Логика / эрудиция | draft · 7 раундов decided; играем 5 из 7 approved на раунд |

## Контент

| Документ | Назначение | Статус |
|----------|------------|--------|
| [content/README.md](./content/README.md) | Формат кандидатов / approved | draft |
| [content/guess-the-melody/candidates.md](./content/guess-the-melody/candidates.md) | Пул квиза 1 | 10 approved + 2 rejected / раунд |
| [content/guess-the-melody/approved.md](./content/guess-the-melody/approved.md) | Одобренное квиза 1 | approved; в игре все 70; слух/медиа open |
| [content/guess-the-melody/media-needed.md](./content/guess-the-melody/media-needed.md) | Какие файлы и ссылки нужны для 70 вопросов | ждёт ссылок |
| [content/memes/candidates.md](./content/memes/candidates.md) | Пул кандидатов квиза 2 | approved + backlog + rejected |
| [content/memes/approved.md](./content/memes/approved.md) | Одобренное квиза 2 | 7–8 / раунд; медиа и «проверить» open |
| [content/logic-erudition/candidates.md](./content/logic-erudition/candidates.md) | Пул квиза 3 | 49 approved + 21 backlog |
| [content/logic-erudition/approved.md](./content/logic-erudition/approved.md) | Одобренное квиза 3 | 7 / раунд: 5 в игре, 2 запасных |

## Техника и этапы

| Документ | Назначение | Статус |
|----------|------------|--------|
| [tech/media-sources.md](./tech/media-sources.md) | API + хранение медиа вне репо | draft |
| [design/](./design/) | Дизайн | not started |
| [quiz-config.md](./quiz-config.md) | Как агенту писать `quizzes/*.json` | decided |
| [implementation/](./implementation/) | Имплементация | in progress: каркас A1 собран; [plan.md](./implementation/plan.md), [structure.md](./implementation/structure.md) |
| [deploy/](./deploy/) | Деплой Pages / CI | not started: [plan.md](./deploy/plan.md) |
| [testing/](./testing/) | Тестирование | not started: [plan.md](./testing/plan.md) |
