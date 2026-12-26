import { PendingLink } from "@/components/nav-pending";
import { ChevronLeft, ChevronRight, Plus, Tags } from "lucide-react";
import { Card, CardTitle, Delta, pctChange } from "@/components/card";
import { CategoryDonut } from "@/components/category-donut";
import { CategoryFilterProvider } from "@/components/category-filter";
import { CountUp } from "@/components/count-up";
import { MonthlyBars } from "@/components/monthly-bars";
import { PageHeader } from "@/components/page-header";
import { Stat } from "@/components/stat";
import { getFinanceOverview, parseMonth } from "@/lib/data/finance";
import { formatMoney, monthName } from "@/lib/format";
import { userNow } from "@/lib/timezone-server";
import { CategoryManager } from "./category-manager";
import { DebtForm } from "./debt-form";
import { DebtList, TransactionList } from "./lists";
import { ModalButton } from "./modal-button";
import { ReconcileForm } from "./reconcile-form";
import { TransactionForm } from "./transaction-form";

export const metadata = { title: "Финансы · Life Planner" };

function monthParam(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function FinancePage({ searchParams }: PageProps<"/finance">) {
  const { month } = await searchParams;
  const now = await userNow();
  const monthDate = parseMonth(typeof month === "string" ? month : null, now);
  const data = await getFinanceOverview(monthDate, { includeSettledDebts: true });
  const { currency } = data;

  const prev = new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1);
  const next = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1);
  const isCurrent =
    monthDate.getFullYear() === now.getFullYear() && monthDate.getMonth() === now.getMonth();

  const balance = data.income - data.expense;
  const savedPct = data.income ? (balance / data.income) * 100 : 0;
  const activeDebts = data.debts.filter((d) => !d.settled);
  const owedToMe = activeDebts.filter((d) => d.direction === "owed_to_me").reduce((s, d) => s + d.display, 0);
  const iOwe = activeDebts.filter((d) => d.direction === "i_owe").reduce((s, d) => s + d.display, 0);

  const btn = "flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition";

  return (
    <>
      <PageHeader
        title="Финансы"
        withCurrency
        center={
          <div className="flex items-center gap-1 rounded-full bg-paper p-1 text-sm">
            <PendingLink
              href={`/finance?month=${monthParam(prev)}`}
              className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-canvas"
              aria-label="Предыдущий месяц"
            >
              <ChevronLeft size={16} />
            </PendingLink>
            <span className="min-w-36 text-center font-medium">{monthName(monthDate)}</span>
            <PendingLink
              href={`/finance?month=${monthParam(next)}`}
              className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-canvas"
              aria-label="Следующий месяц"
            >
              <ChevronRight size={16} />
            </PendingLink>
          </div>
        }
        actions={
          <>
            <ModalButton
              title="Категории"
              wide
              className={`${btn} bg-paper hover:bg-stone/60`}
              label={
                <>
                  <Tags size={16} /> Категории
                </>
              }
            >
              <CategoryManager categories={data.categories} />
            </ModalButton>
            <ModalButton
              title="Новая операция"
              className={`${btn} bg-ink text-paper hover:bg-ink/85`}
              label={
                <>
                  <Plus size={16} /> Операция
                </>
              }
            >
              <TransactionForm categories={data.categories} defaultCurrency="KGS" />
            </ModalButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <Stat
          tone="ink"
          index={1}
          label="Доходы"
          value={<CountUp value={data.income} currency={currency} />}
          delta={<Delta value={pctChange(data.income, data.prevIncome)} dark />}
          action={
            <ModalButton
              title="Новая операция"
              className="group absolute inset-0 flex cursor-pointer items-start justify-end rounded-[28px] p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              label={
                <>
                  <span className="sr-only">Добавить доход</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-paper/15 transition group-hover:bg-paper group-hover:text-ink">
                    <Plus size={16} />
                  </span>
                </>
              }
            >
              <TransactionForm categories={data.categories} defaultCurrency="KGS" defaultKind="income" />
            </ModalButton>
          }
        />
        <Stat
          tone="paper"
          index={2}
          label="Расходы"
          value={<CountUp value={data.expense} currency={currency} />}
          delta={<Delta value={pctChange(data.expense, data.prevExpense)} goodWhenUp={false} />}
          action={
            <ModalButton
              title="Новая операция"
              className="group absolute inset-0 flex cursor-pointer items-start justify-end rounded-[28px] p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              label={
                <>
                  <span className="sr-only">Добавить расход</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-canvas transition group-hover:bg-ink group-hover:text-paper">
                    <Plus size={16} />
                  </span>
                </>
              }
            >
              <TransactionForm categories={data.categories} defaultCurrency="KGS" defaultKind="expense" />
            </ModalButton>
          }
        />
        <Stat
          tone="stone"
          index={3}
          label="Общий остаток"
          value={<CountUp value={data.totalBalance} currency={currency} />}
          delta={<span className="text-xs text-muted">накоплено к концу месяца</span>}
          link={
            <ModalButton title="Сверить остаток" label="Сверить остаток" className="link-u font-medium">
              <ReconcileForm balance={data.balanceNow} currency={currency} />
            </ModalButton>
          }
          plainDelta
        />
        <Stat
          tone="stone"
          index={3}
          label={isCurrent ? "Остаток за месяц" : `Остаток за ${monthName(monthDate).split(" ")[0].toLowerCase()}`}
          value={<CountUp value={balance} currency={currency} />}
          delta={<span className="text-xs text-muted">отложено {Math.max(0, Math.round(savedPct))}% дохода</span>}
          plainDelta
        />
        <Stat
          tone="stone"
          index={4}
          className="lg:col-span-2 2xl:col-span-1"
          label="Долги"
          value={<CountUp value={owedToMe - iOwe} currency={currency} />}
          delta={
            <span className="text-xs text-muted">
              мне {formatMoney(owedToMe, currency)} · я {formatMoney(iOwe, currency)}
            </span>
          }
          plainDelta
        />
      </div>

      <CategoryFilterProvider>
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Card index={5}>
          <CardTitle hint={monthName(monthDate)}>Куда ушли деньги</CardTitle>
          <CategoryDonut data={data.byCategory} currency={currency} />
        </Card>
        <Card index={6} className="flex flex-col">
          <MonthlyBars data={data.monthly} currency={currency} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card index={7}>
          <CardTitle hint={`${data.transactions.length} за месяц`}>Операции</CardTitle>
          <TransactionList items={data.transactions} currency={currency} categories={data.categories} />
        </Card>
        <Card index={8}>
          <CardTitle
            hint={`${activeDebts.length} активных`}
            action={
              <ModalButton
                title="Новый долг"
                className="flex items-center gap-1.5 rounded-full bg-canvas px-3 py-1.5 text-xs font-medium transition hover:bg-stone"
                label={
                  <>
                    <Plus size={14} /> Долг
                  </>
                }
              >
                <DebtForm defaultCurrency="KGS" categories={data.categories} />
              </ModalButton>
            }
          >
            Долги
          </CardTitle>
          <DebtList items={data.debts} currency={currency} categories={data.categories} />
        </Card>
      </div>
      </CategoryFilterProvider>
    </>
  );
}
