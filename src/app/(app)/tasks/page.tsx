import { PendingLink } from "@/components/nav-pending";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { convert, getDisplayCurrency, getKgsPerUsd } from "@/lib/currency";
import { financeStore, taskStore } from "@/lib/data/store";
import { addDays, monthName, toISODate } from "@/lib/format";
import { userNow } from "@/lib/timezone-server";
import { TasksBoard } from "./board";

export const metadata = { title: "Задачи · Life Planner" };

function monthParam(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const { month, day } = await searchParams;
  const now = await userNow();
  const today = toISODate(now);
  // ?day=YYYY-MM-DD — открыть конкретный день (свайп через границу месяца).
  const dayParam = typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
  const match = dayParam
    ? dayParam.match(/^(\d{4})-(\d{2})/)
    : typeof month === "string"
      ? month.match(/^(\d{4})-(\d{2})$/)
      : null;
  const monthDate = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, 1)
    : new Date(now.getFullYear(), now.getMonth(), 1);
  const start = toISODate(monthDate);
  const end = toISODate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1));
  const isCurrent = today >= start && today < end;
  // Берём на день больше с обеих сторон: при свайпе соседняя карточка за границей месяца уже с задачами.
  const from = addDays(start, -1);
  const to = addDays(end, 1);

  const tasks = taskStore();
  const [monthTasks, openTasks, categories, debts, currency, rate] = await Promise.all([
    tasks.listByDate(from, to),
    tasks.listOpen(),
    tasks.listCategories(),
    financeStore().listDebts(),
    getDisplayCurrency(),
    getKgsPerUsd(),
  ]);

  const monthDebts = debts
    .filter((d) => d.dueDate && d.dueDate >= from && d.dueDate < to)
    .map((d) => ({ ...d, display: convert(d.amount, d.currency, currency, rate) }));

  const prev = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
  const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
  const nav = "flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-canvas";

  return (
    <>
      <PageHeader
        title="Задачи"
        center={
          <div className="flex items-center gap-1 rounded-full bg-paper p-1 text-sm">
            <PendingLink href={`/tasks?month=${monthParam(prev)}`} className={nav} aria-label="Предыдущий месяц">
              <ChevronLeft size={16} />
            </PendingLink>
            <span className="min-w-36 text-center font-medium">{monthName(monthDate)}</span>
            <PendingLink href={`/tasks?month=${monthParam(next)}`} className={nav} aria-label="Следующий месяц">
              <ChevronRight size={16} />
            </PendingLink>
          </div>
        }
        actions={
          !isCurrent && (
            <PendingLink href="/tasks" className="rounded-full bg-paper px-4 py-2.5 text-sm font-medium transition hover:bg-stone/60">
              Сегодня
            </PendingLink>
          )
        }
      />
      <TasksBoard
        key={start}
        month={start}
        today={today}
        initialDate={dayParam ?? (isCurrent ? today : start)}
        monthTasks={monthTasks}
        openTasks={openTasks}
        debts={monthDebts}
        categories={categories}
        currency={currency}
      />
    </>
  );
}
