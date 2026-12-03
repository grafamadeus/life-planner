-- Доступ сайта к таблицам через Data API.
-- В новых проектах Supabase таблицы, созданные в SQL Editor, могут быть
-- закрыты для ролей API, и тогда любой запрос сайта падает с ошибкой.
-- Права безопасны: RLS всё равно пускает каждого только к его строкам.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
