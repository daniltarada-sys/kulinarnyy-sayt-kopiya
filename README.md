# Кулинарный сайт (копия)

Репозиторий содержит текущую версию проекта кулинарного сайта: фронтенд и бэкенд.

## Структура

```
frontend/   — клиентская часть (React + TypeScript + Vite, Tailwind CSS)
backend/    — серверная часть (FastAPI, SQLAlchemy, SQLite)
```

### frontend

- `src/pages` — страницы: главная, вход, регистрация, добавление и редактирование рецепта, «Мои рецепты», админ-панель
- `src/components` — компоненты интерфейса и лэйаута (карточка рецепта, модальное окно, AI-чат и др.)
- `src/store` — состояние авторизации
- `src/api/client.ts` — клиент для обращения к API
- `public/images` — изображения блюд

Запуск:

```bash
cd frontend
npm install
npm run dev
```

### backend

- `main.py` — приложение FastAPI и маршруты
- `models.py`, `schemas.py` — модели БД и схемы данных
- `database.py` — подключение к базе
- `security.py` — авторизация и хеширование паролей
- `seed.py` — наполнение базы начальными данными
- `vector_search.py`, `replacements.py` — поиск и обработка текста

Запуск:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

## Примечания

В репозиторий не включены `node_modules`, `venv`, `__pycache__`, `.idea` и локальные файлы баз данных `*.db` — они восстанавливаются установкой зависимостей и запуском `seed.py`.
