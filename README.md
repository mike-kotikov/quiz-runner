# quiz-runner

Клиентский движок квизов: JSON из `quizzes/` превращается в экраны прохождения.

## Запуск

```bash
npm install
npm run dev
```

Сборка: `npm run build`. Локальный просмотр сборки: `npm run preview`.

Для GitHub Pages сборка идёт с `VITE_BASE=/quiz-runner/`.

Публичный адрес: [https://mike-kotikov.github.io/quiz-runner/](https://mike-kotikov.github.io/quiz-runner/). Репозиторий: [mike-kotikov/quiz-runner](https://github.com/mike-kotikov/quiz-runner). Сборка и выкладка — workflow `.github/workflows/deploy.yml`. Pages не читает runtime env: `VITE_YOUTUBE_API_KEY`, `VITE_SPOTIFY_CLIENT_ID` и `VITE_GOOGLE_CLIENT_ID` задаются в GitHub Actions secrets и вшиваются в статическую сборку. `VITE_SPOTIFY_CLIENT_SECRET` в секреты и в сборку не передавать.

## Ключи

Скопировать `.env.example` в `.env` и заполнить:

- `VITE_YOUTUBE_API_KEY` — ключ YouTube Data API
- `VITE_SPOTIFY_CLIENT_ID` — Client ID приложения Spotify для входа ведущего
- `VITE_GOOGLE_CLIENT_ID` — Client ID Google для входа ведущего в Google Диск

Пустые значения допустимы: текущее воспроизведение YouTube через iframe ключ не требует. Вход в Spotify идёт через Authorization Code with PKCE и только `VITE_SPOTIFY_CLIENT_ID`. Секрет в браузер не отправляется. Для локальной разработки в кабинете Spotify нужен Redirect URI `http://127.0.0.1:5173/`, открывать приложение тоже по этому адресу, не через `localhost`. Для Pages в Spotify добавить Redirect URI `https://mike-kotikov.github.io/quiz-runner/`. Google Диск подключается через Google Identity Services token client и только `VITE_GOOGLE_CLIENT_ID`, без client secret. В Google Cloud нужен authorized JavaScript origin `http://127.0.0.1:5173` для локальной разработки и `https://mike-kotikov.github.io` для Pages, плюс Drive API. Существующие view-ссылки в JSON читаются со scope `drive.readonly`. Если Google client id не задан, экран настроек так и пишет. Подключения ведущего — «Настройки» на стартовом экране. Переменные с префиксом `VITE_` попадают в браузерную сборку. `.env` в git не коммитить.

## Как добавить квиз

1. Положить файл `quizzes/<id>.json`. Как его собирать: [docs/quiz-config.md](./docs/quiz-config.md). Контракт полей: `docs/implementation/schema.md`.
2. Пересобрать приложение. Движок читает только `*.json`.
3. На стартовом экране появится карточка с `title`.

Документация проекта: [docs/README.md](./docs/README.md).
