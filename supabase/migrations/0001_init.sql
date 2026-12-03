-- Life Planner: начальная схема.
-- Каждая таблица принадлежит пользователю (user_id) и защищена RLS:
-- человек видит и меняет только свои строки.

create extension if not exists "pgcrypto";

-- ───────────── Финансы ─────────────

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  color       text not null default '#6366f1',
  icon        text,
  kind        text not null default 'expense' check (kind in ('expense', 'income')),
  created_at  timestamptz not null default now(),
  unique (user_id, name, kind)
);

-- Подкатегория всегда внутри категории («Квартплата» → «Дом»).
-- При вводе операции выбирается подкатегория, категория берётся отсюда.
create table public.subcategories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references public.categories on delete cascade,
  name        text not null,
  created_at  timestamptz not null default now(),
  unique (category_id, name)
);

create table public.transactions (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  kind           text not null check (kind in ('expense', 'income')),
  amount         numeric(14, 2) not null check (amount > 0),
  currency       text not null default 'KGS' check (currency in ('KGS', 'USD')),
  subcategory_id uuid references public.subcategories on delete set null,
  occurred_on    date not null default current_date,
  note           text,
  created_at     timestamptz not null default now()
);
create index transactions_user_date on public.transactions (user_id, occurred_on);

create table public.debts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  direction   text not null check (direction in ('i_owe', 'owed_to_me')),
  person      text not null,
  amount      numeric(14, 2) not null check (amount > 0),
  currency    text not null default 'KGS' check (currency in ('KGS', 'USD')),
  due_date    date,              -- показывается в календаре задач
  note        text,
  settled     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index debts_user_due on public.debts (user_id, due_date) where not settled;

-- ───────────── Задачи ─────────────

create table public.task_categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  color       text not null default '#6366f1',
  unique (user_id, name)
);

create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  title        text not null,
  description  text,
  due_date     date,
  category_id  uuid references public.task_categories on delete set null,
  urgent       boolean not null default false,
  important    boolean not null default false,
  done         boolean not null default false,
  created_at   timestamptz not null default now()
);
create index tasks_user_due on public.tasks (user_id, due_date);

-- ───────────── Когда-нибудь ─────────────

create table public.someday_folders (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  icon        text,
  color       text not null default '#6366f1',
  position    int not null default 0,
  created_at  timestamptz not null default now()
);

create table public.someday_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  folder_id   uuid references public.someday_folders on delete set null,
  title       text not null,
  description text,               -- длинный текст (markdown)
  links       jsonb not null default '[]',  -- [{url, title, image}] для превью
  done        boolean not null default false,
  done_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index someday_items_user_folder on public.someday_items (user_id, folder_id);

-- Файлы и скриншоты лежат в Storage (бакет someday), здесь только ссылки на них.
create table public.someday_attachments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  item_id      uuid not null references public.someday_items on delete cascade,
  storage_path text not null,
  file_name    text not null,
  mime_type    text,
  size_bytes   bigint,
  created_at   timestamptz not null default now()
);

-- ───────────── RLS: только свои строки ─────────────

do $$
declare t text;
begin
  foreach t in array array[
    'categories', 'subcategories', 'transactions', 'debts',
    'task_categories', 'tasks',
    'someday_folders', 'someday_items', 'someday_attachments'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- ───────────── Storage для вложений ─────────────
-- Путь файла: <user_id>/<item_id>/<имя файла>

insert into storage.buckets (id, name, public)
values ('someday', 'someday', false)
on conflict (id) do nothing;

create policy "someday own files" on storage.objects for all to authenticated
  using (bucket_id = 'someday' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'someday' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ───────────── Стартовые категории и папки для нового пользователя ─────────────

create or replace function public.seed_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  cat uuid;
  rec record;
begin
  for rec in
    select * from (values
      ('Дом',         '#6366f1', array['Квартплата', 'Коммунальные', 'Ремонт']),
      ('Еда',         '#22c55e', array['Продукты', 'Кафе и рестораны', 'Доставка']),
      ('Транспорт',   '#f59e0b', array['Такси', 'Топливо', 'Общественный транспорт']),
      ('Развлечения', '#ec4899', array['Кино', 'Игры', 'Подписки']),
      ('Здоровье',    '#06b6d4', array['Аптека', 'Врачи', 'Спорт']),
      ('Другое',      '#94a3b8', array['Подарки', 'Разное'])
    ) as v(name, color, subs)
  loop
    insert into categories (user_id, name, color, kind)
    values (new.id, rec.name, rec.color, 'expense') returning id into cat;
    insert into subcategories (user_id, category_id, name)
    select new.id, cat, unnest(rec.subs);
  end loop;

  insert into categories (user_id, name, color, kind)
  values (new.id, 'Доходы', '#10b981', 'income') returning id into cat;
  insert into subcategories (user_id, category_id, name)
  select new.id, cat, unnest(array['Зарплата', 'Подработка', 'Другое']);

  insert into someday_folders (user_id, name, icon, position)
  select new.id, f.name, f.icon, f.pos
  from (values
    ('Фильмы', 'film', 1), ('Музыка', 'music', 2), ('Игры', 'gamepad-2', 3),
    ('Сайты', 'globe', 4), ('Покупки', 'shopping-bag', 5), ('Мечты', 'star', 6)
  ) as f(name, icon, pos);

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.seed_new_user();
