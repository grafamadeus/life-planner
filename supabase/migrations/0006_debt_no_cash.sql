-- Долг без передачи денег: например, работу сделал, а оплату ещё не получил.
-- При создании такого долга операция не пишется (деньги никуда не уходили и не приходили).
-- Когда долг отмечают возвращённым, пишется обычная операция в выбранную подкатегорию
-- (например, доход «Подработка»), а если подкатегория не выбрана — в «Долги».

alter table public.debts
  add column if not exists no_cash boolean not null default false,
  add column if not exists settle_subcategory_id uuid references public.subcategories on delete set null;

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
    if not new.no_cash then
      insert into transactions (user_id, kind, amount, currency, occurred_on, note, debt_id, debt_event)
      values (new.user_id, open_kind, new.amount, new.currency, new.opened_on, new.person, new.id, 'open');
    end if;
    return new;
  end if;

  -- Операция при открытии есть только у долга, по которому деньги передавались.
  if new.no_cash then
    delete from transactions where debt_id = new.id and debt_event = 'open';
  else
    insert into transactions (user_id, kind, amount, currency, occurred_on, note, debt_id, debt_event)
    values (new.user_id, open_kind, new.amount, new.currency, new.opened_on, new.person, new.id, 'open')
    on conflict do nothing;
  end if;

  update transactions
     set kind = open_kind, amount = new.amount, currency = new.currency, note = new.person,
         occurred_on = new.opened_on
   where debt_id = new.id and debt_event = 'open';
  update transactions
     set kind = settle_kind, amount = new.amount, currency = new.currency, note = new.person,
         subcategory_id = new.settle_subcategory_id
   where debt_id = new.id and debt_event = 'settle';

  if new.settled and not old.settled then
    insert into transactions (user_id, kind, amount, currency, occurred_on, note, subcategory_id, debt_id, debt_event)
    values (new.user_id, settle_kind, new.amount, new.currency, today, new.person,
            new.settle_subcategory_id, new.id, 'settle')
    on conflict do nothing;
  elsif old.settled and not new.settled then
    delete from transactions where debt_id = new.id and debt_event = 'settle';
  end if;
  return new;
end;
$$;

drop trigger if exists debt_cashflow on public.debts;
create trigger debt_cashflow
  after insert or update of direction, person, amount, currency, settled, opened_on,
                            no_cash, settle_subcategory_id on public.debts
  for each row execute function public.debt_cashflow();
