-- Стартовые категории задач: для новых пользователей и для уже созданных.

create or replace function public.seed_task_categories(uid uuid)
returns void
language sql
security definer set search_path = public
as $$
  insert into task_categories (user_id, name, color)
  select uid, c.name, c.color
  from (values
    ('Работа', '#141414'), ('Дом', '#4a4a47'), ('Личное', '#7b7a75'),
    ('Здоровье', '#a3a29d'), ('Учёба', '#c4c3be')
  ) as c(name, color)
  on conflict (user_id, name) do nothing;
$$;

create or replace function public.seed_new_user_tasks()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  perform seed_task_categories(new.id);
  return new;
end $$;

create trigger on_auth_user_created_tasks
  after insert on auth.users
  for each row execute function public.seed_new_user_tasks();

-- Уже зарегистрированные пользователи
select public.seed_task_categories(id) from auth.users;

-- Функцию заполнения не должен вызывать кто угодно из клиента
revoke execute on function public.seed_task_categories(uuid) from public, anon, authenticated;
