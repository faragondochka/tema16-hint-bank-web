# Банк задач с подсказками

Лабораторная работа № 4.
Разработка пользовательского интерфейса для серверного приложения.

## Описание

Веб-приложение для решения задач по математике за 5–9 классы. Интерфейс
подключается к серверу курсовой работы, запрашивает у пользователя его адрес
и сохраняет адрес в `localStorage`.

## Возможности приложения

- Просмотр 45 задач.
- Фильтрация по классу, теме и сложности.
- Поиск по названию и условию.
- Постепенное открытие трёх подсказок.
- Проверка ответа на сервере.
- Показ объяснения после верного решения.
- Сохранение решённых задач в браузере.
- Автоматическое подключение при следующем визите.

## Используемые технологии

- JavaScript
- React
- Vite
- Node.js
- GitHub Actions
- GitHub Pages

## Ссылки

Интерфейс приложения:
https://faragondochka.github.io/tema16-hint-bank-web/

Репозиторий серверной части:
https://github.com/faragondochka/tema16-hint-bank-api

Документация API:
https://faragondochka.github.io/tema16-hint-bank-api/

## Docker-образ сервера

`ghcr.io/faragondochka/tema16-hint-bank-py:latest`

## Инструкция по запуску

### 1. Скачивание Docker-образа

```bash
docker pull ghcr.io/faragondochka/tema16-hint-bank-py:latest
```

### 2. Запуск сервера

```bash
docker run -d --name tema16-hint-bank -p 127.0.0.1:3000:3000 ghcr.io/faragondochka/tema16-hint-bank-py:latest
```

### 3. Открытие интерфейса

Перейдите по ссылке:

https://faragondochka.github.io/tema16-hint-bank-web/

### 4. Подключение к серверу

В поле «Адрес сервера» введите:

`localhost:3000`

Нажмите кнопку «Подключиться к банку».

После успешного подключения адрес автоматически сохраняется в `localStorage`.

## Локальный запуск интерфейса

```bash
npm ci
npm run dev
```

Интерфейс будет доступен по адресу: http://localhost:5173

## Проверка

```bash
npm test          # 69 тестов
npm run lint      # проверка кода
npm run build     # production-сборка
npm run check     # линтер и тесты
```
