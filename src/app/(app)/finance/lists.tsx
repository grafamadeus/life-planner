"use client";

import { Check, ChevronDown, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { useCategoryFilter } from "@/components/category-filter";
import { Modal } from "@/components/modal";
import type { Category, Debt, Transaction } from "@/lib/data/types";
import { formatDate, formatMoney, type Currency } from "@/lib/format";
import { debtsWord, groupDebts, type DebtGroup } from "@/lib/debts";
import { deleteDebt, deleteTransaction, setDebtSettled } from "./actions";
import { DebtForm } from "./debt-form";
import { TransactionForm } from "./transaction-form";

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
  items: allItems,
  currency,
  categories,
}: {
  items: (Transaction & { display: number })[];
  currency: Currency;
  categories: Category[];
}) {
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const LIMIT = 12;
  const filter = useCategoryFilter();
  const only = filter?.selected ?? null;
  const top = useRef<HTMLDivElement>(null);
  // Фильтр из «Куда ушли деньги»: только расходы этой категории.
  const items = only
    ? allItems.filter((t) => t.kind === "expense" && (t.categoryName ?? "Без категории") === only)
    : allItems;

  // На телефоне список ниже диаграммы: после выбора категории прокручиваем к нему.
  useEffect(() => {
    const el = top.current;
    if (!only || !el) return;
    const r = el.getBoundingClientRect();
    if (r.top > window.innerHeight || r.bottom < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [only]);

  const chip = only && (
    <div className="mb-3 flex items-center gap-2 text-sm">
      <button
        onClick={() => filter?.toggle(null)}
        className="flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-paper transition hover:bg-ink/85"
        aria-label="Снять фильтр"
      >
        {only} <X size={13} />
      </button>
      <span className="text-xs text-muted">
        {items.length} {items.length === 1 ? "операция" : items.length < 5 && items.length > 0 ? "операции" : "операций"} ·{" "}
        {formatMoney(
          items.reduce((s, t) => s + t.display, 0),
          currency,
        )}
      </span>
    </div>
  );

  if (allItems.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted">
        В этом месяце операций нет. Нажмите «Операция», чтобы добавить первую.
      </p>
    );
  }

  const visible = showAll || only ? items : items.slice(0, LIMIT);
  const byDay = new Map<string, typeof items>();
  for (const t of visible) byDay.set(t.occurredOn, [...(byDay.get(t.occurredOn) ?? []), t]);

  return (
    <div ref={top} className="scroll-mt-24 space-y-5">
      {chip}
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
                    <button
                      onClick={() => !t.debtId && setEditing(t)}
                      title={t.debtId ? "Меняется вместе с долгом" : "Изменить"}
                      className={`min-w-0 flex-1 text-left ${t.debtId ? "cursor-default" : ""}`}
                    >
                      <div className="truncate text-sm font-medium">
                        {t.subcategoryName ?? "Без подкатегории"}
                      </div>
                      <div className="truncate text-xs text-muted">
                        {t.categoryName ?? "—"}
                        {t.note && ` · ${t.note}`}
                      </div>
                    </button>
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
                    {t.debtId ? (
                      <span className="w-[26px] shrink-0" />
                    ) : (
                      <DeleteButton
                        label="Удалить операцию"
                        onConfirm={() => {
                          setRemoving(t.id);
                          start(() => deleteTransaction(t.id));
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {!only && items.length > LIMIT && (
        <button
          onClick={() => setShowAll((v) => !v)}
          className="w-full rounded-full bg-canvas py-2.5 text-sm font-medium transition hover:bg-stone"
        >
          {showAll ? "Свернуть" : `Показать все ${items.length}`}
        </button>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Операция">
        {editing && (
          <TransactionForm
            key={editing.id}
            categories={categories}
            defaultCurrency="KGS"
            initial={editing}
          />
        )}
      </Modal>
    </div>
  );
}

export function DebtList({
  items,
  currency,
  categories,
}: {
  items: (Debt & { display: number })[];
  currency: Currency;
  categories: Category[];
}) {
  const [editing, setEditing] = useState<Debt | null>(null);
  if (items.length === 0) {
    return <p className="py-12 text-center text-sm text-muted">Долгов нет</p>;
  }

  return (
    <>
      <ul className="divide-y divide-dashed divide-line">
        {groupDebts(items).map((g) =>
          g.items.length === 1 ? (
            <DebtRow key={g.key} d={g.items[0]} currency={currency} onEdit={setEditing} />
          ) : (
            <DebtGroupRow key={g.key} g={g} currency={currency} onEdit={setEditing} />
          ),
        )}
      </ul>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Долг">
        {editing && (
          <DebtForm key={editing.id} defaultCurrency="KGS" initial={editing} categories={categories} />
        )}
      </Modal>
    </>
  );
}

/** Человек с несколькими долгами: итог в одной строке, по нажатию раскрывается список. */
function DebtGroupRow({
  g,
  currency,
  onEdit,
}: {
  g: DebtGroup;
  currency: Currency;
  onEdit: (d: Debt) => void;
}) {
  const [open, setOpen] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const overdue = g.nextDue && g.nextDue < today;
  const plus = g.net >= 0;
  return (
    <li className={g.active === 0 ? "opacity-40" : undefined}>
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3 text-left"
      >
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-canvas text-[11px] font-semibold">
          {g.person[0]?.toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{g.person}</div>
          <div className="truncate text-xs text-muted">
            {g.active > 0 ? `${g.active} ${debtsWord(g.active)}` : "всё возвращено"}
            {g.nextDue && (
              <span className={overdue ? "font-semibold text-down" : ""}>
                {" · "}
                {overdue ? "просрочено, " : "ближайший до "}
                {formatDate(g.nextDue)}
              </span>
            )}
          </div>
        </div>
        {g.active > 0 && (
          <div className={`font-semibold tabular-nums ${plus ? "text-up" : "text-down"}`}>
            {plus ? "+" : "−"}
            {formatMoney(Math.abs(g.net), currency)}
          </div>
        )}
        <ChevronDown
          size={16}
          className={`shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul className="fade-in mb-2 ml-3 divide-y divide-dashed divide-line border-l border-line pl-4">
          {g.items.map((d) => (
            <DebtRow key={d.id} d={d} currency={currency} onEdit={onEdit} hidePerson />
          ))}
        </ul>
      )}
    </li>
  );
}

function DebtRow({
  d,
  currency,
  onEdit,
  hidePerson = false,
}: {
  d: Debt & { display: number };
  currency: Currency;
  onEdit: (d: Debt) => void;
  hidePerson?: boolean;
}) {
  const [, start] = useTransition();
  const today = new Date().toISOString().slice(0, 10);
  const mine = d.direction === "owed_to_me";
  const overdue = !d.settled && d.dueDate && d.dueDate < today;
  return (
    <li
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
      <button onClick={() => onEdit(d)} title="Изменить" className="min-w-0 flex-1 text-left">
        <div className={`truncate font-medium ${d.settled ? "line-through" : ""}`}>
          {hidePerson ? d.note || (mine ? "Должен мне" : "Я должен") : d.person}
        </div>
        <div className="truncate text-xs text-muted">
          {mine ? "должен мне" : "я должен"}
          {` · с ${formatDate(d.openedOn)}`}
          {d.noCash && !d.settled && (mine ? " · ожидаю оплату" : " · без передачи денег")}
          {d.dueDate && (
            <span className={overdue ? "font-semibold text-down" : ""}>
              {" · "}
              {overdue ? "просрочено, " : "до "}
              {formatDate(d.dueDate)}
            </span>
          )}
          {!hidePerson && d.note && ` · ${d.note}`}
        </div>
      </button>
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
}
