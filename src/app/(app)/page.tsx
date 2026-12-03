import Link from "next/link";
import { Check } from "lucide-react";
import { Card, CardTitle, Delta, pctChange, type Tone } from "@/components/card";
import { CategoryDonut } from "@/components/category-donut";
import { CountUp } from "@/components/count-up";
import { Gauge } from "@/components/gauge";
import { MiniBars, Ring, Sparkline } from "@/components/mini-charts";
import { MonthlyBars } from "@/components/monthly-bars";
import { PageHeader } from "@/components/page-header";
import { getDashboardData } from "@/lib/data/dashboard";
import { formatDate, formatMoney } from "@/lib/format";

const QUADRANT = {
  "true-true": "Срочно · важно",
  "true-false": "Срочно",
  "false-true": "Важно",
  "false-false": "Потом",
} as const;

export default async function DashboardPage() {
  const data = await getDashboardData();
  const { currency } = data;
  const balance = data.income - data.expense;
  const prevBalance = data.prevIncome - data.prevExpense;
  const savedPct = data.income ? (balance / data.income) * 100 : 0;

  const past = data.monthly.filter((m) => m.income || m.expense);
  const lastIncomes = past.slice(-6).map((m) => m.income);
  const lastExpenses = past.slice(-8).map((m) => m.expense);

  const done = data.tasksToday.filter((t) => t.done).length;
  const owedToMe = sum(data.debts.filter((d) => d.direction === "owed_to_me"));
  const iOwe = sum(data.debts.filter((d) => d.direction === "i_owe"));

  return (
    <>
      <PageHeader title="Главная" withCurrency />

      {/* Показатели месяца */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          tone="ink"
          index={1}
          label="Доходы"
          value={<CountUp value={data.income} currency={currency} />}
          delta={<Delta value={pctChange(data.income, data.prevIncome)} dark />}
          visual={<MiniBars values={lastIncomes} light />}
          href="/finance"
          link="Все доходы"
        />
        <Stat
          tone="paper"
          index={2}
          label="Расходы"
          value={<CountUp value={data.expense} currency={currency} />}
          delta={<Delta value={pctChange(data.expense, data.prevExpense)} goodWhenUp={false} />}
          visual={lastExpenses.length > 1 && <Sparkline values={lastExpenses} />}
          href="/finance"
          link="Все расходы"
        />
        <Stat
          tone="stone"
          index={3}
          label="Остаток"
          value={<CountUp value={balance} currency={currency} />}
          delta={<Delta value={pctChange(balance, prevBalance)} />}
          visual={<Ring percent={savedPct} />}
          href="/finance"
          link="Куда уходят деньги"
        />
        <Stat
          tone="stone"
          index={4}
          label="Когда-нибудь"
          value={<CountUp value={data.somedayCount} />}
          delta={
            <span className="text-xs text-muted">
              уже сделано {data.somedayDone}
            </span>
          }
          visual={<MiniBars values={[3, 5, 4, 6, 5, 7, 6, 8, 7, 9]} />}
          href="/someday"
          link="Открыть список"
          plainDelta
        />
      </div>

      {/* Задачи и динамика */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card tone="ink" index={5} className="flex flex-col">
          <CardTitle>Задачи на сегодня</CardTitle>
          {data.tasksToday.length === 0 ? (
            <p className="flex-1 py-12 text-center text-sm text-paper/60">
              На сегодня задач нет. Хороший день, чтобы заглянуть в «Когда-нибудь».
            </p>
          ) : (
            <>
              <Gauge value={done} max={data.tasksToday.length} label="выполнено" />
              <ul className="mt-6 space-y-2.5">
                {data.tasksToday.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 text-sm">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        t.done ? "border-paper bg-paper text-ink" : "border-paper/30"
                      }`}
                    >
                      {t.done && <Check size={13} strokeWidth={3} />}
                    </span>
                    <span className={`flex-1 ${t.done ? "text-paper/40 line-through" : ""}`}>
                      {t.title}
                    </span>
                    <span className="text-[11px] text-paper/50">
                      {QUADRANT[`${t.urgent}-${t.important}`]}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link href="/tasks" className="link-u mt-6 text-sm font-medium">
            Открыть календарь
          </Link>
        </Card>

        <Card index={6} className="flex flex-col">
          <MonthlyBars data={data.monthly} currency={currency} />
        </Card>
      </div>

      {/* Долги и категории */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card index={7}>
          <CardTitle
            hint={`${data.debts.length} активных`}
            action={
              <div className="flex gap-2 text-xs">
                <span className="rounded-full bg-up/12 px-2.5 py-1 font-semibold text-up">
                  мне должны {formatMoney(owedToMe, currency)}
                </span>
                <span className="rounded-full bg-down/10 px-2.5 py-1 font-semibold text-down">
                  я должен {formatMoney(iOwe, currency)}
                </span>
              </div>
            }
          >
            Долги
          </CardTitle>
          {data.debts.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted">Долгов нет</p>
          ) : (
            <ul className="divide-y divide-dashed divide-line">
              {data.debts.map((d) => {
                const mine = d.direction === "owed_to_me";
                return (
                  <li key={d.id} className="flex items-center gap-4 py-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-canvas text-sm font-semibold">
                      {d.person[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{d.person}</div>
                      <div className="text-xs text-muted">
                        {mine ? "должен мне" : "я должен"}
                        {d.dueDate && ` · вернуть до ${formatDate(d.dueDate)}`}
                      </div>
                    </div>
                    <div className={`font-semibold tabular-nums ${mine ? "text-up" : "text-down"}`}>
                      {mine ? "+" : "−"}
                      {formatMoney(d.amount, currency)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card index={8}>
          <CardTitle hint="в этом месяце">Куда ушли деньги</CardTitle>
          <CategoryDonut data={data.byCategory} currency={currency} />
        </Card>
      </div>
    </>
  );
}

function sum(list: { amount: number }[]) {
  return list.reduce((s, d) => s + d.amount, 0);
}

function Stat({
  tone,
  index,
  label,
  value,
  delta,
  visual,
  href,
  link,
  plainDelta = false,
}: {
  tone: Tone;
  index: number;
  label: string;
  value: React.ReactNode;
  delta: React.ReactNode;
  visual: React.ReactNode;
  href: string;
  link: string;
  plainDelta?: boolean;
}) {
  const dark = tone === "ink";
  return (
    <Card tone={tone} index={index} className="flex flex-col">
      <div className={`text-sm ${dark ? "text-paper/70" : "text-muted"}`}>{label}</div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-[28px] font-semibold leading-tight tracking-tight">
            {value}
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs">
            {delta}
            {!plainDelta && (
              <span className={dark ? "text-paper/60" : "text-muted"}>
                к прошлому месяцу
              </span>
            )}
          </div>
        </div>
        <div className="shrink-0">{visual}</div>
      </div>
      <div
        className={`mt-5 border-t border-dashed pt-3 ${dark ? "border-paper/20" : "border-ink/15"}`}
      >
        <Link href={href} className="link-u text-sm font-medium">
          {link}
        </Link>
      </div>
    </Card>
  );
}
