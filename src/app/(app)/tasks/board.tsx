"use client";

import { Check, ChevronLeft, ChevronRight, Coins, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { Card, CardTitle } from "@/components/card";
import { Modal } from "@/components/modal";
import type { Debt, Task, TaskCategory } from "@/lib/data/types";
import { addDays, formatDate, formatMoney, toISODate, type Currency } from "@/lib/format";
import { QUADRANTS, quadrantOf } from "@/lib/quadrants";
import { moveTask, setTaskDone } from "./actions";
import { DayPager, type DayPagerApi } from "./day-pager";
import { TaskForm } from "./task-form";

type DebtDue = Debt & { display: number };

type Patch =
  | { type: "done"; id: string; done: boolean }
  | { type: "move"; id: string; urgent: boolean; important: boolean };

function applyPatch(list: Task[], p: Patch): Task[] {
  return list.map((t) =>
    t.id !== p.id
      ? t
      : p.type === "done"
        ? { ...t, done: p.done }
        : { ...t, urgent: p.urgent, important: p.important },
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export function TasksBoard({
  month,
  today,
  initialDate,
  monthTasks,
  openTasks,
  debts,
  categories,
  currency,
}: {
  /** Первый день показанного месяца, YYYY-MM-DD */
  month: string;
  today: string;
  initialDate: string;
  monthTasks: Task[];
  openTasks: Task[];
  debts: DebtDue[];
  categories: TaskCategory[];
  currency: Currency;
}) {
  const router = useRouter();
  const pager = useRef<DayPagerApi | null>(null);
  const [selected, setSelected] = useState(initialDate);
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [, start] = useTransition();
  const [monthList, patchMonth] = useOptimistic(monthTasks, applyPatch);
  const [openList, patchOpen] = useOptimistic(openTasks, applyPatch);

  function patch(p: Patch, run: () => Promise<void>) {
    start(async () => {
      patchMonth(p);
      patchOpen(p);
      await run();
    });
  }
  const toggle = (t: Task) =>
    patch({ type: "done", id: t.id, done: !t.done }, () => setTaskDone(t.id, !t.done));
  const move = (id: string, urgent: boolean, important: boolean) =>
    patch({ type: "move", id, urgent, important }, () => moveTask(id, urgent, important));

  // Свайп ушёл за границу месяца — открываем соседний месяц на этом дне.
  const monthEnd = toISODate(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 1));
  function changeDay(date: string) {
    setSelected(date);
    if (date < month || date >= monthEnd) {
      start(() => router.push(`/tasks?day=${date}`, { scroll: false }));
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card index={1}>
          <Calendar
            month={month}
            today={today}
            selected={selected}
            onSelect={(d) => pager.current?.go(d)}
            tasks={monthList}
            debts={debts}
          />
        </Card>

        <DayPager
          selected={selected}
          onChange={changeDay}
          keyboard={editing === null}
          apiRef={pager}
          className="rise"
          style={{ "--i": 2 } as React.CSSProperties}
          render={(date, active) => (
            <DayCard
              date={date}
              today={today}
              tasks={monthList.filter((t) => t.dueDate === date)}
              debts={debts.filter((d) => d.dueDate === date)}
              currency={currency}
              onStep={(dir) => (active ? pager.current?.step(dir) : undefined)}
              onAdd={() => setEditing("new")}
              onToggle={toggle}
              onOpen={setEditing}
            />
          )}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {QUADRANTS.map((q, i) => (
          <Quadrant
            key={q.key}
            index={3 + i}
            quadrant={q}
            tone={i === 0 ? "ink" : i === 1 ? "paper" : "stone"}
            tasks={openList.filter((t) => t.urgent === q.urgent && t.important === q.important)}
            today={today}
            onDrop={(id) => move(id, q.urgent, q.important)}
            onToggle={toggle}
            onOpen={setEditing}
          />
        ))}
      </div>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing && editing !== "new" ? "Задача" : "Новая задача"}
      >
        <TaskForm
          key={editing === "new" ? `new-${selected}` : editing?.id}
          task={editing && editing !== "new" ? editing : undefined}
          categories={categories}
          defaultDate={selected}
        />
      </Modal>
    </>
  );
}

function DayCard({
  date,
  today,
  tasks,
  debts,
  currency,
  onStep,
  onAdd,
  onToggle,
  onOpen,
}: {
  date: string;
  today: string;
  tasks: Task[];
  debts: DebtDue[];
  currency: Currency;
  onStep: (dir: 1 | -1) => void;
  onAdd: () => void;
  onToggle: (t: Task) => void;
  onOpen: (t: Task) => void;
}) {
  const arrow = "flex h-7 w-7 items-center justify-center rounded-full transition hover:bg-paper/15 active:scale-90";
  const hint = date === today ? "сегодня" : date === addDays(today, -1) ? "вчера" : date === addDays(today, 1) ? "завтра" : undefined;
  return (
    <section className="flex w-full min-w-0 select-none flex-col rounded-[28px] bg-ink p-5 text-paper sm:p-6">
      <CardTitle
        hint={hint}
        action={
          <div className="flex items-center gap-2">
            <div className="hidden items-center rounded-full bg-paper/10 p-0.5 sm:flex">
              <button onClick={() => onStep(-1)} className={arrow} aria-label="Предыдущий день" title="Предыдущий день (←)">
                <ChevronLeft size={15} />
              </button>
              <button onClick={() => onStep(1)} className={arrow} aria-label="Следующий день" title="Следующий день (→)">
                <ChevronRight size={15} />
              </button>
            </div>
            <button
              onClick={onAdd}
              className="flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-paper/85"
            >
              <Plus size={14} /> Задача
            </button>
          </div>
        }
      >
        {capitalize(formatDate(date, { weekday: "long", day: "numeric", month: "long" }))}
      </CardTitle>

      {tasks.length === 0 && debts.length === 0 ? (
        <p className="flex flex-1 items-center justify-center py-10 text-center text-sm text-paper/50">
          На этот день ничего нет
        </p>
      ) : (
        <ul className="space-y-1">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-xl px-1 py-2 transition hover:bg-paper/5">
              <CheckBox done={t.done} onClick={() => onToggle(t)} dark />
              <button
                onClick={() => onOpen(t)}
                className={`min-w-0 flex-1 text-left text-sm transition ${t.done ? "text-paper/40 line-through" : ""}`}
              >
                <div className="break-words [overflow-wrap:anywhere]">{t.title}</div>
                {t.categoryName && <div className="text-xs text-paper/45">{t.categoryName}</div>}
              </button>
              <span className="shrink-0 text-[11px] text-paper/50">{quadrantOf(t).short}</span>
            </li>
          ))}
          {debts.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl px-1 py-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-paper/15">
                <Coins size={12} />
              </span>
              <div className="min-w-0 flex-1 text-sm">
                <div className="truncate">
                  {d.direction === "owed_to_me" ? `${d.person} возвращает долг` : `Вернуть долг: ${d.person}`}
                </div>
                <div className="text-xs text-paper/45">из раздела «Финансы»</div>
              </div>
              <span
                className={`shrink-0 text-sm font-semibold tabular-nums ${
                  d.direction === "owed_to_me" ? "text-[#6fe0b0]" : "text-[#ff8e89]"
                }`}
              >
                {d.direction === "owed_to_me" ? "+" : "−"}
                {formatMoney(d.display, currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CheckBox({ done, onClick, dark = false }: { done: boolean; onClick: () => void; dark?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={done ? "Снять отметку" : "Отметить выполненной"}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
        done
          ? dark
            ? "border-paper bg-paper text-ink"
            : "border-ink bg-ink text-paper"
          : dark
            ? "border-paper/30 hover:border-paper"
            : "border-ink/25 hover:border-ink"
      }`}
    >
      {done && <Check size={13} strokeWidth={3} />}
    </button>
  );
}

function Calendar({
  month,
  today,
  selected,
  onSelect,
  tasks,
  debts,
}: {
  month: string;
  today: string;
  selected: string;
  onSelect: (d: string) => void;
  tasks: Task[];
  debts: DebtDue[];
}) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const offset = (first.getDay() + 6) % 7; // понедельник первый
  const daysInMonth = new Date(y, m, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, i) => {
    const day = i - offset + 1;
    return day >= 1 && day <= daysInMonth ? toISODate(new Date(y, m - 1, day)) : null;
  });

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 text-center text-xs text-muted">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((date, i) => {
          if (!date) return <div key={i} />;
          const list = tasks.filter((t) => t.dueDate === date);
          const open = list.filter((t) => !t.done).length;
          const hasDebt = debts.some((d) => d.dueDate === date);
          const isSel = date === selected;
          const isToday = date === today;
          const weekend = i % 7 >= 5;
          return (
            <button
              key={date}
              onClick={() => onSelect(date)}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl text-sm transition-all duration-200 sm:aspect-[1.5] ${
                isSel
                  ? "scale-[1.04] bg-ink text-paper shadow-lg"
                  : isToday
                    ? "bg-canvas ring-2 ring-ink"
                    : "hover:bg-canvas"
              } ${!isSel && weekend ? "text-muted" : ""}`}
            >
              <span className="font-semibold">{Number(date.slice(8))}</span>
              <span className="mt-1 flex h-1.5 items-center gap-0.5">
                {Array.from({ length: Math.min(open, 3) }, (_, k) => (
                  <span key={k} className={`h-1.5 w-1.5 rounded-full ${isSel ? "bg-paper" : "bg-ink"}`} />
                ))}
                {list.length > 0 && open === 0 && (
                  <Check size={10} strokeWidth={3} className={isSel ? "text-paper/60" : "text-muted"} />
                )}
                {hasDebt && <span className="h-1.5 w-1.5 rounded-full bg-[#d99a2b]" title="Возврат долга" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ink" /> задачи
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#d99a2b]" /> возврат долга
        </span>
        <span className="flex items-center gap-1.5">
          <Check size={11} strokeWidth={3} /> всё сделано
        </span>
      </div>
    </div>
  );
}

function Quadrant({
  quadrant,
  tone,
  index,
  tasks,
  today,
  onDrop,
  onToggle,
  onOpen,
}: {
  quadrant: (typeof QUADRANTS)[number];
  tone: "ink" | "paper" | "stone";
  index: number;
  tasks: Task[];
  today: string;
  onDrop: (id: string) => void;
  onToggle: (t: Task) => void;
  onOpen: (t: Task) => void;
}) {
  const [over, setOver] = useState(false);
  const dark = tone === "ink";

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        const id = e.dataTransfer.getData("text/task-id");
        if (id) onDrop(id);
      }}
      className={`min-w-0 rounded-[28px] transition-transform duration-200 ${over ? "scale-[1.015]" : ""}`}
    >
      <Card
        tone={tone}
        index={index}
        className={`h-full min-h-56 transition-shadow ${over ? (dark ? "ring-4 ring-ink/30" : "ring-4 ring-ink/15") : ""}`}
      >
        <div className="mb-3 flex items-start justify-between">
          <div>
            <h3 className="font-semibold">{quadrant.title}</h3>
            <p className={`text-xs ${dark ? "text-paper/55" : "text-muted"}`}>{quadrant.hint}</p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              dark ? "bg-paper/15" : "bg-ink/8"
            }`}
          >
            {tasks.length}
          </span>
        </div>

        {tasks.length === 0 ? (
          <p className={`py-8 text-center text-sm ${dark ? "text-paper/40" : "text-muted"}`}>
            Перетащите сюда задачу
          </p>
        ) : (
          <ul className="space-y-1.5">
            {tasks.map((t) => {
              const overdue = t.dueDate && t.dueDate < today;
              return (
                <li
                  key={t.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/task-id", t.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  className={`group flex cursor-grab items-center gap-3 rounded-2xl px-3 py-2.5 transition active:cursor-grabbing ${
                    dark ? "bg-paper/8 hover:bg-paper/12" : tone === "paper" ? "bg-canvas hover:bg-stone/60" : "bg-paper/60 hover:bg-paper"
                  } ${t.done ? "opacity-40" : ""}`}
                >
                  <CheckBox done={t.done} onClick={() => onToggle(t)} dark={dark} />
                  <button onClick={() => onOpen(t)} className="min-w-0 flex-1 text-left">
                    <div className={`break-words text-sm font-medium [overflow-wrap:anywhere] ${t.done ? "line-through" : ""}`}>{t.title}</div>
                    <div className={`truncate text-xs ${dark ? "text-paper/50" : "text-muted"}`}>
                      {t.dueDate ? (
                        <span className={overdue ? (dark ? "text-[#ff8e89]" : "text-down") : ""}>
                          {overdue ? "просрочено · " : ""}
                          {t.dueDate === today ? "сегодня" : formatDate(t.dueDate, { day: "numeric", month: "short" })}
                        </span>
                      ) : (
                        "без даты"
                      )}
                      {t.categoryName && ` · ${t.categoryName}`}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
