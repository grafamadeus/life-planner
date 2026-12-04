"use client";

import { useActionState, useEffect, useState } from "react";
import { useCloseModal } from "@/components/modal";
import { Segmented } from "@/components/segmented";
import type { Debt } from "@/lib/data/types";
import type { Currency } from "@/lib/format";
import { addDebt, type FormState } from "./actions";

/** Новый долг или правка существующего (initial). */
export function DebtForm({
  defaultCurrency,
  initial,
}: {
  defaultCurrency: Currency;
  initial?: Debt;
}) {
  const close = useCloseModal();
  const [state, action, pending] = useActionState<FormState, FormData>(addDebt, {
    ok: false,
  });
  const [direction, setDirection] = useState<"owed_to_me" | "i_owe">(initial?.direction ?? "owed_to_me");
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? defaultCurrency);

  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  return (
    <form action={action} className="space-y-4">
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

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Вернуть до</span>
        <input type="date" name="dueDate" defaultValue={initial?.dueDate ?? ""} className="field" />
        <span className="mt-1.5 block text-xs text-muted">
          Дата появится в календаре задач.
        </span>
      </label>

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
