-- Долги в доходах и расходах.
-- «Я должен» при создании = деньги пришли (доход), «мне должны» = деньги ушли (расход).
-- При возврате долга — обратная операция в день возврата.
-- Операции создаёт и обновляет триггер, поэтому они всегда совпадают с долгом.
-- Долги, созданные до этой миграции, операций не получают (их деньги уже учтены в прошлом),
-- но их возврат с этого момента учитывается.

alter table public.transactions
  add column if not exists debt_id uuid references public.debts on delete cascade,
  add column if not exists debt_event text check (debt_event in ('open', 'settle'));

create unique index if not exists transactions_debt_event
  on public.transactions (debt_id, debt_event)
  where debt_id is not null;

create or replace function public.debt_cashflow()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  open_kind   text := case when new.direction = 'i_owe' then 'income' else 'expense' end;
  settle_kind text := case when new.direction = 'i_owe' then 'expense' else 'income' end;
  today       date := (now() at time zone 'Asia/Bishkek')::date;
begin
  if tg_op = 'INSERT' then
    insert into transactions (user_id, kind, amount, currency, occurred_on, note, debt_id, debt_event)
    values (new.user_id, open_kind, new.amount, new.currency, today, new.person, new.id, 'open');
    return new;
  end if;

  -- Правка долга: связанные операции следуют за ним.
  update transactions
     set kind = open_kind, amount = new.amount, currency = new.currency, note = new.person
   where debt_id = new.id and debt_event = 'open';
  update transactions
     set kind = settle_kind, amount = new.amount, currency = new.currency, note = new.person
   where debt_id = new.id and debt_event = 'settle';

  if new.settled and not old.settled then
    insert into transactions (user_id, kind, amount, currency, occurred_on, note, debt_id, debt_event)
    values (new.user_id, settle_kind, new.amount, new.currency, today, new.person, new.id, 'settle')
    on conflict do nothing;
  elsif old.settled and not new.settled then
    delete from transactions where debt_id = new.id and debt_event = 'settle';
  end if;
  return new;
end;
$$;

drop trigger if exists debt_cashflow on public.debts;
create trigger debt_cashflow
  after insert or update of direction, person, amount, currency, settled on public.debts
  for each row execute function public.debt_cashflow();
