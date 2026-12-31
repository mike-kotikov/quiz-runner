# Структура файлов проекта

**Статус:** decided 2026-12-27  
**Обновлено:** 2026-12-27

Раскладка под один клиентский движок. Новый квиз = новый JSON в `quizzes/`, без новой папки в `src/`.

Опора на обычные правила React + Vite:

- группировать по смыслу задачи, без глубокого шаблона «на вырост»;
- общее не знает про квиз, экраны собирают куски вместе;
- тесты лежат рядом с файлом;
- без `index.ts`-бочек: Vite хуже трясёт такой импорт;
- пустые каталоги заранее не создаём.

Источники: [Robin Wieruch, React Folder Structure](https://www.robinwieruch.de/react-folder-structure/), [Bulletproof React](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), [Vite public dir](https://vite.dev/guide/assets.html).

---

## Корень репозитория

```
quiz-runner/
  docs/                      ← уже есть: требования, контент, планы
  quizzes/                   ← только конфиги; движок читает *.json
  public/                    ← favicon и файлы с фиксированным именем
  src/                       ← код приложения
  index.html
  package.json
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  vite.config.ts
  eslint.config.js
  .gitignore
  README.md
  .github/workflows/deploy.yml
```

`quizzes/` остаётся в корне, как решили: агенту удобно класть конфиги, не заходя в `src/`.

`docs/` в бандл не попадает.

`public/` не используем для квизов и медиа. Туда только то, что Vite должен скопировать как есть.

Локальные медиа ведущего в репо не кладём.

---

## `src/`

```
src/
  main.tsx                   ← точка входа
  vite-env.d.ts

  app/                       ← оболочка: роутер, layout, маршруты
    App.tsx
    router.tsx
    routes/
      HomeRoute.tsx
      QuizRoute.tsx
      QuizEndRoute.tsx

  screens/                   ← экраны целиком
    home/
      HomeScreen.tsx
      QuizCard.tsx
    play/
      PlayScreen.tsx
      QuestionStage.tsx
      RoundIntroStage.tsx
      ChoiceGrid.tsx
      ConfettiBurst.tsx
      PlayControls.tsx
      ConfirmLeaveDialog.tsx
    end/
      EndScreen.tsx

  quiz/                      ← правила прохождения, без вёрстки
    session.ts
    buildPlaySteps.ts
    keyboard.ts
    useQuizSession.ts

  content/                   ← загрузка и проверка JSON
    loadQuizCatalog.ts
    quizSchema.ts
    quizTypes.ts
    clipDurationOptions.ts
    catalogTypes.ts

  config/
    env.ts

  media/                     ← один src → плеер или ошибка
    resolveMediaSrc.ts
    mediaKind.ts
    clipDurations.ts
    YoutubePlayer.tsx
    FilePlayer.tsx
    ImageView.tsx
    MediaStage.tsx
    useClipWindow.ts

  ui/                        ← крупные кнопки и оболочка без знания квиза
    Button.tsx
    IconButton.tsx

  styles/
    tokens.css
    global.css
```

Почему так, а не `components/`, `hooks/`, `utils/` на весь проект: экран прохождения, схема JSON и плеер меняются по разным причинам. Папка `quiz/` не должна знать про CSS, `media/` не должна знать про раунды.

Почему без `features/melody`, `features/memes`: это данные, не код. Иначе каждый новый квиз снова потребует папку в `src/`.

Почему без `stores/`, `api/`, `lib/`: нет сервера, нет глобального стора. Состояние квиза живёт в `quiz/useQuizSession.ts`.

---

## Куда класть новый файл

| Что появилось | Куда |
|---------------|------|
| Новый квиз или правка вопросов | `quizzes/<id>.json` |
| Новый экран | `src/screens/<имя>/` |
| Правило клавиш, reveal, переход | `src/quiz/` |
| Поле схемы JSON | `src/content/quizSchema.ts` + `docs/implementation/schema.md` |
| YouTube / файл / картинка | `src/media/` |
| Кнопка без текста квиза | `src/ui/` |
| Цвет, кегль, отступ | `src/styles/tokens.css` |
| Тест | рядом: `session.test.ts` |

Импорты только вниз:

```
app → screens → quiz / content / media / ui
quiz, content, media, ui  не импортируют screens и app
ui не импортирует quiz, content, media
```

Алиас `@/` → `src/`.

Имена: компоненты `PascalCase.tsx`, хуки `useCamelCase.ts`, остальное `camelCase.ts`. Папки — короткое английское имя слоя.

---

## Как это расширяется

| Изменение | Что трогаем |
|-----------|-------------|
| Четвёртый квиз | один JSON |
| Новый `answer.mode` | схема, session, один блок на `PlayScreen` |
| Новый тип медиа | `media/resolveMediaSrc.ts` + плеер |
| Другая тема оформления | `tokens.css`, без новых экранов |
| Песочницу убрать | удалить или переименовать файлы в `quizzes/`; код не меняется |

Если позже появится настоящая вторая фича (например отдельный режим репетиции), её можно вынести рядом с `screens/`, не ломая текущие слои.

---

## Что сознательно не делаем

- Папка на каждый квиз внутри `src/`
- `src/components/` как свалка всех экранов
- Класть JSON в `public/quizzes/` и читать `fetch`: список файлов на Pages так не получить
- Монорепо и пакет `engine` отдельно от UI: для одного вечера это лишний контур
