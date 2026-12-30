# План деплоя

**Статус:** in progress  
**Обновлено:** 2026-12-30  
**Имплементация:** [../implementation/plan.md](../implementation/plan.md)

Цель: статический билд на GitHub Pages. Pages не отдаёт runtime env: `VITE_` значения вшиваются в сборку.

Имя репозитория: **`quiz-runner`**. Аккаунт: **`mike-kotikov`**. Project Pages → `base: '/quiz-runner/'`.

Публичный URL: [https://mike-kotikov.github.io/quiz-runner/](https://mike-kotikov.github.io/quiz-runner/)

---

## Шаг D1. Репозиторий

1. Публичный репозиторий `quiz-runner` создан: [https://github.com/mike-kotikov/quiz-runner](https://github.com/mike-kotikov/quiz-runner).
2. Залить код + `docs/` + `quizzes/`. Медиа в git не класть.

**DoD:** `main` на GitHub, локальный `npm run build` ок.

---

## Шаг D2. Vite `base`

- User/org Pages (`https://<user>.github.io/`): `base: '/'`.
- Project Pages (`https://mike-kotikov.github.io/quiz-runner/`): `base: '/quiz-runner/'`.

Локальный `dev` / `preview` оставляем с `/`. В CI передаём `VITE_BASE=/quiz-runner/`.

Hash-роутинг уже режет проблему 404 на внутренних экранах: сервер всегда отдаёт `index.html`.

---

## Шаг D3. GitHub Actions

Файл `.github/workflows/deploy.yml`:

- `push` в `main` и ручной `workflow_dispatch`;
- `npm ci` → `npm run build` → upload `dist` → `deploy-pages`;
- permissions: `contents: read`, `pages: write`, `id-token: write`.

В Settings → Pages источник: **GitHub Actions**.

Сборка читает только эти Actions secrets:

- `VITE_YOUTUBE_API_KEY`
- `VITE_SPOTIFY_CLIENT_ID`
- `VITE_GOOGLE_CLIENT_ID`

`VITE_SPOTIFY_CLIENT_SECRET` в secrets и в бандл не класть. Браузерный вход Spotify идёт через PKCE и только client id.

---

## Шаг D4. Первый выкат

1. Включить Pages: Settings → Pages → Source: GitHub Actions.
2. Добавить три Actions secrets из списка выше.
3. Дождаться зелёного workflow.
4. Открыть URL, пройти песочницу.
5. URL записан в этот файл и в [README.md](../../README.md).

**DoD A4:** заглушка или песочница открывается по публичному URL.

---

## Кабинеты Spotify и Google для Pages

Добавить в кабинет Spotify Redirect URI:

`https://mike-kotikov.github.io/quiz-runner/`

Добавить в Google Cloud authorized JavaScript origin:

`https://mike-kotikov.github.io`

Локальные значения остаются: Spotify `http://127.0.0.1:5173/`, Google `http://127.0.0.1:5173`.

---

## Шаг D5. Смоук на Pages (A5, часть 2)

Тот же чеклист, что локально: [../testing/plan.md](../testing/plan.md).

Отдельно на Pages:

- карточки всех файлов из `quizzes/`;
- YouTube с этого origin;
- битый `src` показывает ошибку;
- hash-ссылка на квиз открывается напрямую.

Локальные пути с Pages почти наверняка не откроются — это ожидаемо, ведущий готовит `src` под способ запуска.

---

## Шаг D6. Повторный деплой и откат

- Новый JSON в `quizzes/` → commit → push в `main` → новый билд. Без пересборки карточка не появится.
- Откат: revert коммита или повторный deploy предыдущего `main`.
- Запасной план вечера: локальный `npm run preview` с ноутбука, если Pages недоступен.

---

## Что ещё не решено

Нет открытых вопросов по имени репо и URL. Осталось включить Pages, положить три Actions secrets и добавить Redirect URI / JavaScript origin в кабинетах Spotify и Google.
