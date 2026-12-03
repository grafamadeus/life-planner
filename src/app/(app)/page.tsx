import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Circle,
  Scale,
  Sparkles,
} from "lucide-react";
import { Card, StatCard } from "@/components/card";
import { ExpensePie } from "@/components/expense-pie";
import { Topbar } from "@/components/topbar";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/data/dashboard";
import { formatDate, formatMoney, monthName } from "@/lib/format";

const QUADRANT = {
  "true-true": { label: "Срочно и важно", cls: "bg-rose-50 text-rose-600" },
  "true-false": { label: "Срочно", cls: "bg-amber-50 text-amber-600" },
  "false-true": { label: "Важно", cls: "bg-indigo-50 text-indigo-600" },
  "false-false": { label: "Потом", cls: "bg-slate-100 text-slate-500" },
} as const;

export default async function DashboardPage() {
  const [user, data] = await Promise.all([getCurrentUser(), getDashboardData()]);
  const balance = data.income - data.expense;
  const owedToMe = data.debts
    .filter((d) => d.direction === "owed_to_me")
    .reduce((s, d) => s + d.amount, 0);
  const iOwe = data.debts
    .filter((d) => d.direction === "i_owe")
    .reduce((s, d) => s + d.amount, 0);
  const doneToday = data.tasksToday.filter((t) => t.done).length;

  return (
    <>
      <Topbar user={user!} title="Главная" />

      <p className="-mt-4 mb-6 text-sm capitalize text-slate-500">{monthName()}</p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Доходы за месяц"
          value={formatMoney(data.income)}
          icon={<ArrowUpRight size={20} />}
          tone="green"
        />
        <StatCard
          label="Расходы за месяц"
          value={formatMoney(data.expense)}
          icon={<ArrowDownRight size={20} />}
          tone="rose"
        />
        <StatCard
          label="Остаток"
          value={formatMoney(balance)}
          hint={balance >= 0 ? "Вы в плюсе" : "Расходы больше доходов"}
          icon={<Scale size={20} />}
          tone="indigo"
        />
        <StatCard
          label="Когда-нибудь"
          value={String(data.somedayCount)}
          hint="отложенных идей и планов"
          icon={<Sparkles size={20} />}
          tone="amber"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card
          title="Куда ушли деньги"
          className="xl:col-span-2"
          action={<Link href="/finance" className="text-xs font-medium text-indigo-600 hover:underline">Все финансы</Link>}
        >
          <ExpensePie data={data.byCategory} />
        </Card>

        <Card
          title={`Задачи на сегодня · ${doneToday}/${data.tasksToday.length}`}
          action={<Link href="/tasks" className="text-xs font-medium text-indigo-600 hover:underline">Календарь</Link>}
        >
          {data.tasksToday.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">На сегодня задач нет</p>
          ) : (
            <ul className="space-y-3">
              {data.tasksToday.map((t) => {
                const q = QUADRANT[`${t.urgent}-${t.important}`];
                return (
                  <li key={t.id} className="flex items-center gap-3">
                    {t.done ? (
                      <CheckCircle2 size={18} className="shrink-0 text-emerald-500" />
                    ) : (
                      <Circle size={18} className="shrink-0 text-slate-300" />
                    )}
                    <span className={`flex-1 text-sm ${t.done ? "text-slate-400 line-through" : "text-slate-700"}`}>
                      {t.title}
                    </span>
                    <span className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${q.cls}`}>{q.label}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title="Долги и ближайшие возвраты"
        className="mt-4"
        action={
          <div className="flex gap-4 text-xs">
            <span className="text-emerald-600">Мне должны: {formatMoney(owedToMe)}</span>
            <span className="text-rose-600">Я должен: {formatMoney(iOwe)}</span>
          </div>
        }
      >
        {data.debts.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Долгов нет</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.debts.map((d) => (
              <li key={d.id} className="flex items-center gap-4 py-3">
                <div className={`rounded-xl p-2 ${d.direction === "owed_to_me" ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>
                  <CalendarClock size={18} />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-slate-900">{d.person}</div>
                  <div className="text-xs text-slate-500">
                    {d.direction === "owed_to_me" ? "Должен мне" : "Я должен"}
                    {d.dueDate && ` · вернуть до ${formatDate(d.dueDate)}`}
                  </div>
                </div>
                <div className={`text-sm font-semibold ${d.direction === "owed_to_me" ? "text-emerald-600" : "text-rose-600"}`}>
                  {d.direction === "owed_to_me" ? "+" : "−"}
                  {formatMoney(d.amount)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
