"use client";

import { Check, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import type { Debt, Transaction } from "@/lib/data/types";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { deleteDebt, deleteTransaction, setDebtSettled } from "./actions";

/** Кнопка удаления в два нажатия, без системных диалогов. */
function DeleteButton({ onConfirm, label }: { onConfirm: () => void; label: string }) {
  const [armed, setArmed] = useState(false);
  return armed ? (
    <button
      onClick={onConfirm}
      onMouseLeave={() => setArmed(false)}
      className="rounded-full bg-down px-2.5 py-1 text-[11px] font-semibold text-paper"
    >
      Удалить?
    </button>
  ) : (
    <button
      onClick={() => setArmed(true)}
      aria-label={label}
      className="rounded-full p-1.5 text-muted opacity-0 transition group-hover:opacity-100 hover:text-down focus:opacity-100 max-sm:opacity-60"
    >
      <Trash2 size={14} />
    </button>
  );
}

export function TransactionList({
  items,
  currency,
}: {
  items: (Transaction & { display: number })[];
  currency: Currency;
}) {
  const [pending, start] = useTransition();
  const [removing, setRemoving] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const LIMIT = 12;

  if (items.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted">
        В этом месяце операций нет. Нажмите «Операция», чтобы добавить первую.
      </p>
    );
  }

  const visible = showAll ? items : items.slice(0, LIMIT);
  const byDay = new Map<string, typeof items>();
  for (const t of visible) byDay.set(t.occurredOn, [...(byDay.get(t.occurredOn) ?? []), t]);

  return (
    <div className="space-y-5">
      {[...byDay].map(([day, list]) => {
        const net = list.reduce((s, t) => s + (t.kind === "income" ? t.display : -t.display), 0);
        return (
          <div key={day}>
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>{formatDate(day, { day: "numeric", month: "long", weekday: "short" })}</span>
              <span className="tabular-nums">{formatMoney(net, currency)}</span>
            </div>
            <ul className="divide-y divide-dashed divide-line">
              {list.map((t) => {
                const income = t.kind === "income";
                const foreign = t.currency !== currency;
                return (
                  <li
                    key={t.id}
                    className={`group flex items-center gap-3 py-2.5 transition-opacity ${
                      pending && removing === t.id ? "opacity-30" : ""
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        income ? "bg-up/12 text-up" : "bg-canvas"
                      }`}
                    >
                      {(t.subcategoryName ?? "?")[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {t.subcategoryName ?? "Без подкатегории"}
                      </div>
                      <div className="truncate text-xs text-muted">
                        {t.categoryName ?? "—"}
                        {t.note && ` · ${t.note}`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-semibold tabular-nums ${income ? "text-up" : ""}`}>
                        {income ? "+" : "−"}
                        {formatMoney(t.display, currency)}
                      </div>
                      {foreign && (
                        <div className="text-[11px] text-muted tabular-nums">
                          {formatMoney(t.amount, t.currency)}
                        </div>
                      )}
                    </div>
                    <DeleteButton
                      label="Удалить операцию"
                      onConfirm={() => {
                        setRemoving(t.id);
                        start(() => deleteTransaction(t.id));
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {items.length > LIMIT && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="w-full rounded-full bg-canvas py-2.5 text-sm font-medium transition hover:bg-stone"
        >
          {showAll ? "Свернуть" : `Показать все ${items.length}`}
        </button>
      )}
    </div>
  );
}

export function DebtList({
  items,
  currency,
}: {
  items: (Debt & { display: number })[];
  currency: Currency;
}) {
  const [, start] = useTransition();
  const today = new Date().toISOString().slice(0, 10);

  if (items.length === 0) {
    return <p className="py-12 text-center text-sm text-muted">Долгов нет</p>;
  }

  return (
    <ul className="divide-y divide-dashed divide-line">
      {items.map((d) => {
        const mine = d.direction === "owed_to_me";
        const overdue = !d.settled && d.dueDate && d.dueDate < today;
        return (
          <li
            key={d.id}
            className={`group flex items-center gap-3 py-3 transition-opacity duration-300 ${
              d.settled ? "opacity-40" : ""
            }`}
          >
            <button
              onClick={() => start(() => setDebtSettled(d.id, !d.settled))}
              aria-label={d.settled ? "Отметить как не возвращённый" : "Отметить как возвращённый"}
              title={d.settled ? "Вернуть в активные" : "Вернули"}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                d.settled ? "border-ink bg-ink text-paper" : "border-ink/25 hover:border-ink"
              }`}
            >
              {d.settled && <Check size={14} strokeWidth={3} />}
            </button>
            <div className="min-w-0 flex-1">
              <div className={`truncate font-medium ${d.settled ? "line-through" : ""}`}>
                {d.person}
              </div>
              <div className="truncate text-xs text-muted">
                {mine ? "должен мне" : "я должен"}
                {d.dueDate && (
                  <span className={overdue ? "font-semibold text-down" : ""}>
                    {" · "}
                    {overdue ? "просрочено, " : "до "}
                    {formatDate(d.dueDate)}
                  </span>
                )}
                {d.note && ` · ${d.note}`}
              </div>
            </div>
            <div className="text-right">
              <div className={`font-semibold tabular-nums ${mine ? "text-up" : "text-down"}`}>
                {mine ? "+" : "−"}
                {formatMoney(d.display, currency)}
              </div>
              {d.currency !== currency && (
                <div className="text-[11px] text-muted tabular-nums">
                  {formatMoney(d.amount, d.currency)}
                </div>
              )}
            </div>
            <DeleteButton label="Удалить долг" onConfirm={() => start(() => deleteDebt(d.id))} />
          </li>
        );
      })}
    </ul>
  );
}
