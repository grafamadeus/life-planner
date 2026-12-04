-- Дата долга: когда взял или дал в долг. Её видно в списке и можно поменять в форме.
-- Для уже созданных долгов (в том числе перенесённых из Trello) берётся дата создания записи
-- по времени Бишкека. Операция «Взял/Дал в долг» ставится на эту дату.

alter table public.debts add column if not exists opened_on date;

update public.debts
   set opened_on = (created_at at time zone 'Asia/Bishkek')::date
 where opened_on is null;

alter table public.debts
  alter column opened_on set default ((now() at time zone 'Asia/Bishkek')::date),
  alter column opened_on set not null;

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
    values (new.user_id, open_kind, new.amount, new.currency, new.opened_on, new.person, new.id, 'open');
    return new;
  end if;

  update transactions
     set kind = open_kind, amount = new.amount, currency = new.currency, note = new.person,
         occurred_on = new.opened_on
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
  after insert or update of direction, person, amount, currency, settled, opened_on on public.debts
  for each row execute function public.debt_cashflow();

-- Уже созданные операции «Взял/Дал в долг» переносим на дату долга.
update public.transactions t
   set occurred_on = d.opened_on
  from public.debts d
 where t.debt_id = d.id and t.debt_event = 'open' and t.occurred_on <> d.opened_on;
