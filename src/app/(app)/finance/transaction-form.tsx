"use client";

import { keepValues } from "@/lib/keep-form-values";
import { Search } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useCloseModal } from "@/components/modal";
import { Segmented } from "@/components/segmented";
import type { Category, Kind, Transaction } from "@/lib/data/types";
import { type Currency } from "@/lib/format";
import { useToday } from "@/components/time-zone";
import { addTransaction, type FormState } from "./actions";
import { DateField } from "@/components/date-field";

/**
 * Новая операция или правка существующей (initial). Выбирается только
 * подкатегория, категория подставляется сама.
 */
export function TransactionForm({
  categories,
  defaultCurrency,
  defaultKind = "expense",
  initial,
}: {
  categories: Category[];
  defaultCurrency: Currency;
  /** Что выбрано при открытии новой операции: расход или доход. */
  defaultKind?: Kind;
  initial?: Transaction;
}) {
  const today = useToday();
  const close = useCloseModal();
  const [state, action, pending] = useActionState<FormState, FormData>(
    addTransaction,
    { ok: false },
  );
  const [kind, setKind] = useState<Kind>(initial?.kind ?? defaultKind);
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? defaultCurrency);
  const [subId, setSubId] = useState(initial?.subcategoryId ?? "");
  const [query, setQuery] = useState("");
  // Подсказка «выберите подкатегорию» показывается сразу, без запроса к серверу.
  const [needSub, setNeedSub] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const submit = keepValues(action);

  useEffect(() => {
    if (state.ok) close();
  }, [state, close]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((c) => c.kind === kind)
      .map((c) => ({
        ...c,
        subcategories: c.subcategories.filter(
          (s) =>
            !q ||
            s.name.toLowerCase().includes(q) ||
            c.name.toLowerCase().includes(q),
        ),
      }))
      .filter((c) => c.subcategories.length);
  }, [categories, kind, query]);

  const picked = categories
    .flatMap((c) => c.subcategories.map((s) => ({ ...s, category: c.name })))
    .find((s) => s.id === subId);

  return (
    <form
      onSubmit={(e) => {
        if (!subId) {
          e.preventDefault();
          setNeedSub(true);
          pickerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        submit(e);
      }}
      className="space-y-4"
    >
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="subcategoryId" value={subId} />

      <Segmented
        className="w-full [&>button]:flex-1"
        value={kind}
        onChange={(k) => {
          setKind(k);
          setSubId("");
          setNeedSub(false);
        }}
        options={[
          { value: "expense", label: "Расход" },
          { value: "income", label: "Доход" },
        ]}
      />

      <div className="flex gap-2">
        <input
          name="amount"
          defaultValue={initial?.amount}
          inputMode="decimal"
          autoFocus={!initial}
          placeholder="Сумма"
          className="field text-2xl font-semibold"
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

      <div ref={pickerRef}>
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className={`font-medium ${needSub ? "text-down" : ""}`}>
            {needSub ? "Выберите подкатегорию" : "Подкатегория"}
          </span>
          {picked && (
            <span className="text-muted">
              категория: <b className="font-semibold text-ink">{picked.category}</b>
            </span>
          )}
        </div>
        <label className="relative block">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти: квартплата, такси…"
            className="field pl-9"
          />
        </label>
        <div
          className={`mt-3 max-h-56 space-y-3 overflow-y-auto rounded-2xl pr-1 transition-shadow ${
            needSub ? "p-2 ring-2 ring-down/60" : ""
          }`}
        >
          {groups.length === 0 && (
            <p className="py-4 text-center text-sm text-muted">
              Ничего не нашлось. Добавьте подкатегорию в «Категориях».
            </p>
          )}
          {groups.map((c) => (
            <div key={c.id}>
              <div className="mb-1.5 text-xs text-muted">{c.name}</div>
              <div className="flex flex-wrap gap-1.5">
                {c.subcategories.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => {
                      setSubId(s.id);
                      setNeedSub(false);
                    }}
                    className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
                      s.id === subId
                        ? "bg-ink text-paper"
                        : "bg-canvas hover:bg-stone"
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <DateField
          name="occurredOn"
          defaultValue={initial?.occurredOn ?? today}
          ariaLabel="Дата операции"
        />
        <input name="note" defaultValue={initial?.note ?? ""} placeholder="Заметка" className="field" />
      </div>

      {needSub ? (
        <p className="text-sm text-down">Выберите подкатегорию в списке выше, остальное уже заполнено.</p>
      ) : (
        state.error && <p className="text-sm text-down">{state.error}</p>
      )}

      <button
        disabled={pending}
        className="w-full rounded-full bg-ink py-3.5 text-sm font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending
          ? "Сохраняю…"
          : initial
            ? "Сохранить"
            : kind === "expense"
              ? "Добавить расход"
              : "Добавить доход"}
      </button>
    </form>
  );
}
