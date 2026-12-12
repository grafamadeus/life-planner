"use client";

import { keepValues } from "@/lib/keep-form-values";
import { useActionState, useEffect, useState } from "react";
import { useCloseModal } from "@/components/modal";
import { Segmented } from "@/components/segmented";
import type { Category, Debt } from "@/lib/data/types";
import { type Currency } from "@/lib/format";
import { useToday } from "@/components/time-zone";
import { addDebt, type FormState } from "./actions";
import { DateField } from "@/components/date-field";

/** Новый долг или правка существующего (initial). */
export function DebtForm({
  defaultCurrency,
  initial,
  categories,
}: {
  defaultCurrency: Currency;
  initial?: Debt;
  categories: Category[];
}) {
  const today = useToday();
  const close = useCloseModal();
  const [state, action, pending] = useActionState<FormState, FormData>(addDebt, {
    ok: false,
  });
  const [direction, setDirection] = useState<"owed_to_me" | "i_owe">(initial?.direction ?? "owed_to_me");
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? defaultCurrency);
  const [noCash, setNoCash] = useState(initial?.noCash ?? false);
  const mine = direction === "owed_to_me";
  // Куда записать операцию при возврате: мне вернули — доход, я вернул — расход.
  const settleCats = categories.filter(
    (c) => c.kind === (mine ? "income" : "expense") && c.subcategories.length,
  );

  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="direction" value={direction} />
      <input type="hidden" name="currency" value={currency} />

      <Segmented
        className="w-full [&>button]:flex-1"
        value={direction}
        onChange={setDirection}
        options={[
          { value: "owed_to_me", label: "Мне должны" },
          { value: "i_owe", label: "Я должен" },
        ]}
      />

      <input
        name="person"
        defaultValue={initial?.person}
        autoFocus={!initial}
        placeholder={direction === "owed_to_me" ? "Кто должен" : "Кому должен"}
        className="field"
        autoComplete="off"
      />

      <div className="flex gap-2">
        <input
          name="amount"
          defaultValue={initial?.amount}
          inputMode="decimal"
          placeholder="Сумма"
          className="field text-xl font-semibold"
          autoComplete="off"
        />
        <Segmented
          size="sm"
          className="shrink-0 self-center"
          value={currency}
          onChange={setCurrency}
          options={[
            { value: "KGS", label: "сом" },
            { value: "USD", label: "$" },
          ]}
        />
      </div>

      <div className="rounded-2xl bg-canvas p-3.5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="noCash"
            checked={noCash}
            onChange={(e) => setNoCash(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-ink)]"
          />
          <span>
            <span className="block text-sm font-medium">
              {mine ? "Ожидаю оплату" : "Без передачи денег"}
            </span>
            <span className="block text-xs text-muted">
              {mine
                ? "Работу сделал, денег ещё не получил. В расходы не попадёт, а когда оплатят, запишется в доходы."
                : "Например, подарок или услуга в долг: денег на руки не получал. В доходы не попадёт, а когда верну, запишется в расходы."}
            </span>
          </span>
        </label>
        {noCash && (
          <label className="mt-3 block">
            <span className="mb-1.5 block text-xs text-muted">
              {mine ? "Куда записать доход, когда оплатят" : "Куда записать расход, когда верну"}
            </span>
            <select
              key={direction}
              name="settleSubcategoryId"
              defaultValue={initial?.direction === direction ? (initial.settleSubcategoryId ?? "") : ""}
              className="field bg-paper"
            >
              <option value="">Долги</option>
              {settleCats.map((c) => (
                <optgroup key={c.id} label={c.name}>
                  {c.subcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className="mb-1.5 block text-sm font-medium">
            {noCash ? (mine ? "Должны с" : "Должен с") : mine ? "Дал в долг" : "Взял в долг"}
          </span>
          <DateField
            name="openedOn"
            defaultValue={initial?.openedOn ?? today}
            ariaLabel="Дата взятия"
          />
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Вернуть до</span>
          <DateField
            name="dueDate"
            defaultValue={initial?.dueDate}
            placeholder="Не указано"
            clearable
            ariaLabel="Вернуть до"
          />
        </div>
      </div>
      <p className="-mt-2 text-xs text-muted">
        Дата взятия определяет месяц в доходах и расходах. Срок возврата появится в календаре задач.
      </p>

      <input name="note" defaultValue={initial?.note ?? ""} placeholder="Заметка" className="field" />

      {state.error && <p className="text-sm text-down">{state.error}</p>}

      <button
        disabled={pending}
        className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Сохраняю…" : initial ? "Сохранить" : "Добавить долг"}
      </button>
    </form>
  );
}
