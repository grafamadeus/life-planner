# Life Planner

Сайт для личных финансов, задач и списка «Когда-нибудь». Next.js + Supabase, вход через Google.

## Разделы

- **Главная**: доходы, расходы и остаток за месяц, траты по категориям, задачи на сегодня, ближайшие возвраты долгов.
- **Финансы**: операции по подкатегориям, графики, долги.
- **Задачи**: календарь (клик по дате показывает задачи и возвраты долгов) и матрица «срочно / важно» с перетаскиванием.
- **Когда-нибудь**: папки и карточки с длинным описанием, файлами и скриншотами (Supabase Storage) и ссылками с превью.

## Валюта

Суммы хранятся в соме (KGS) или долларах (USD). Переключатель «Сом / Доллар» вверху страницы пересчитывает всё по курсу [open.er-api.com](https://open.er-api.com) (обновляется раз в 12 часов; если сервис недоступен, берётся запасной курс из `src/lib/currency.ts`).

## Посмотреть дизайн без настройки

```bash
npm install
NEXT_PUBLIC_DEMO=1 npm run dev
```

Откройте http://localhost:3000. Данные примерные, вход не нужен.

## Настоящий запуск

1. Создайте проект на [supabase.com](https://supabase.com) (бесплатный тариф).
2. В Supabase откройте **SQL Editor** и выполните по очереди файлы из `supabase/migrations/` (`0001_init.sql`, `0002_task_categories.sql`, `0003_grants.sql`, `0004_debt_cashflow.sql`, `0005_debt_opened_on.sql`, `0006_debt_no_cash.sql`).
3. Вход через Google:
   - В [Google Cloud Console](https://console.cloud.google.com/apis/credentials) создайте **OAuth client ID** (тип Web application).
   - В **Authorized redirect URIs** добавьте `https://<ваш-проект>.supabase.co/auth/v1/callback`.
   - В Supabase: **Authentication → Sign In / Providers → Google**, включите и вставьте Client ID и Client Secret.
   - В Supabase: **Authentication → URL Configuration** добавьте адрес сайта (`http://localhost:3000` и боевой домен) в Redirect URLs.
4. Скопируйте `.env.example` в `.env.local` и заполните `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Project Settings → API).
5. `npm run dev`.

## Публикация

Проще всего через [Vercel](https://vercel.com): импортируйте репозиторий и добавьте те же переменные окружения.

## Структура

- `src/app/(app)/` — страницы после входа (главная и разделы)
- `src/app/login`, `src/app/auth/` — вход через Google и выход
- `src/proxy.ts` — обновление сессии и перенаправление на вход
- `src/lib/data/` — запросы к базе
- `supabase/migrations/` — схема базы с защитой RLS (каждый видит только свои данные)
