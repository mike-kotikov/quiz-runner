# Implementation

Инструкции и заметки по имплементации фронтенда. Статус: **in progress** (движок прохождения собран, визуальная доводка впереди).  
**Обновлено:** 2026-12-27

Планы: [plan.md](./plan.md) · схема: [schema.md](./schema.md) · структура: [structure.md](./structure.md) · деплой: [../deploy/plan.md](../deploy/plan.md) · смоук: [../testing/plan.md](../testing/plan.md)

## Чеклист

- [x] Стек зафиксирован: Vite + React + TypeScript, hash-роутинг, Zod, CSS-переменные (версии пакетов — при каркасе)
- [x] Структура: папка `quizzes/` с JSON-конфигами; старт собирает карточки по `title`
- [x] Каркас Vite/`base`/hash-роутинг
- [x] Контракт контента: JSON-схема в [schema.md](./schema.md); лимит строки 10 000; только `*.json`
- [x] Контракт медиа: один `src`; ошибка загрузки на UI; пути готовит ведущий под способ запуска
- [x] Структура каталогов в [structure.md](./structure.md)
- [ ] Спеки по квизам (компоненты ↔ экраны)
- [x] Команды `dev` / `build` / `preview`
- [x] Пошаговый план имплементации в [plan.md](./plan.md); открытые пункты шага 0 закрыты
- [x] Тестовые конфиги в `quizzes/`
- [x] Известные ограничения: визуальная доводка экранов (шаг 6) ещё не сделана; деплой после локального смоука
- [x] Связь с [workflow.md](../workflow.md) A1–A3 и B6–B7

## Команды

```bash
npm install
npm run dev
npm run build
npm run preview
```

Локально `base` = `/`. Для Pages: `VITE_BASE=/quiz-runner/ npm run build`.
