"use client";

import { keepValues } from "@/lib/keep-form-values";
import { useActionState, useEffect, useState } from "react";
import { useCloseModal } from "@/components/modal";
import { formatMoney, type Currency } from "@/lib/format";
import { reconcileBalance, type FormState } from "./actions";

/** «Сверить остаток»: вводим реальную сумму на счету, разница записывается корректировкой. */
export function ReconcileForm({ balance, currency }: { balance: number; currency: Currency }) {
  const close = useCloseModal();
  const [state, action, pending] = useActionState<FormState, FormData>(reconcileBalance, {
    ok: false,
  });
  const [value, setValue] = useState("");

  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  const raw = value.replace(/\s/g, "").replace(",", ".");
  const actual = raw ? Number(raw) : NaN;
  const diff = isFinite(actual) ? Math.round((actual - balance) * 100) / 100 : null;

  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <div className="rounded-2xl bg-canvas p-3.5">
        <div className="text-xs text-muted">Общий остаток на сайте</div>
        <div className="text-xl font-semibold tabular-nums">{formatMoney(balance, currency)}</div>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Сколько на самом деле, {currency === "USD" ? "$" : "сом"}</span>
        <input
          name="actual"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          inputMode="decimal"
          placeholder="Сумма на карте и наличными"
          className="field text-xl font-semibold"
          autoComplete="off"
        />
      </label>

      <p className="text-sm">
        {diff === null ? (
          <span className="text-muted">
            Разница запишется сегодняшней операцией в категорию «Корректировка», и общий остаток
            совпадёт с реальным. Она войдёт в доходы или расходы этого месяца.
          </span>
        ) : diff === 0 ? (
          <span className="text-muted">Совпадает, ничего записывать не нужно.</span>
        ) : diff > 0 ? (
          <>
            Будет записан доход <b className="text-up">+{formatMoney(diff, currency)}</b> «Корректировка».
          </>
        ) : (
          <>
            Будет записан расход <b>−{formatMoney(-diff, currency)}</b> «Корректировка».
          </>
        )}
      </p>

      {state.error && <p className="text-sm text-down">{state.error}</p>}

      <button
        disabled={pending || !diff}
        className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Сохраняю…" : "Сверить"}
      </button>
    </form>
  );
}
