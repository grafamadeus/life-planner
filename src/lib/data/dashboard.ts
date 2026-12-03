import { isDemo } from "@/lib/env";
import {
  convert,
  getDisplayCurrency,
  getKgsPerUsd,
  type Currency,
} from "@/lib/currency";
import { MONTHS_SHORT, monthBounds, toISODate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type CategorySlice = { name: string; amount: number };

export type MonthPoint = {
  month: string;
  income: number;
  expense: number;
  current: boolean;
};

export type DashboardTask = {
  id: string;
  title: string;
  urgent: boolean;
  important: boolean;
  done: boolean;
};

export type DashboardDebt = {
  id: string;
  person: string;
  amount: number;
  direction: "i_owe" | "owed_to_me";
  dueDate: string | null;
};

export type DashboardData = {
  currency: Currency;
  income: number;
  expense: number;
  prevIncome: number;
  prevExpense: number;
  byCategory: CategorySlice[];
  monthly: MonthPoint[];
  tasksToday: DashboardTask[];
  debts: DashboardDebt[];
  somedayCount: number;
  somedayDone: number;
};

type TxRow = {
  amount: number;
  currency: Currency;
  kind: "income" | "expense";
  occurred_on: string;
  subcategory: { category: { name: string } | null } | null;
};

export async function getDashboardData(): Promise<DashboardData> {
  const [currency, rate] = await Promise.all([
    getDisplayCurrency(),
    getKgsPerUsd(),
  ]);
  const fx = (amount: number, from: Currency) =>
    convert(amount, from, currency, rate);

  if (isDemo) return demoData(currency, fx);

  const supabase = await createClient();
  const now = new Date();
  const yearStart = `${now.getFullYear()}-01-01`;
  const { start: monthStart, end: monthEnd } = monthBounds(now);
  const { start: prevStart } = monthBounds(
    new Date(now.getFullYear(), now.getMonth() - 1, 1),
  );
  const today = toISODate(now);

  const [tx, tasks, debts, someday] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "amount, currency, kind, occurred_on, subcategory:subcategories(category:categories(name))",
      )
      .gte("occurred_on", prevStart < yearStart ? prevStart : yearStart)
      .lt("occurred_on", monthEnd),
    supabase
      .from("tasks")
      .select("id, title, urgent, important, done")
      .eq("due_date", today)
      .order("done")
      .order("created_at"),
    supabase
      .from("debts")
      .select("id, person, amount, currency, direction, due_date")
      .eq("settled", false)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
    supabase.from("someday_items").select("done"),
  ]);

  const monthly: MonthPoint[] = MONTHS_SHORT.map((m, i) => ({
    month: m,
    income: 0,
    expense: 0,
    current: i === now.getMonth(),
  }));
  let income = 0, expense = 0, prevIncome = 0, prevExpense = 0;
  const slices = new Map<string, number>();

  for (const row of (tx.data ?? []) as unknown as TxRow[]) {
    const amount = fx(Number(row.amount), row.currency);
    const isExpense = row.kind === "expense";
    const date = row.occurred_on;

    if (date >= yearStart) {
      const point = monthly[Number(date.slice(5, 7)) - 1];
      if (isExpense) point.expense += amount;
      else point.income += amount;
    }
    if (date >= monthStart) {
      if (isExpense) {
        expense += amount;
        const name = row.subcategory?.category?.name ?? "Без категории";
        slices.set(name, (slices.get(name) ?? 0) + amount);
      } else income += amount;
    } else if (date >= prevStart) {
      if (isExpense) prevExpense += amount;
      else prevIncome += amount;
    }
  }

  const items = someday.data ?? [];

  return {
    currency,
    income,
    expense,
    prevIncome,
    prevExpense,
    byCategory: [...slices]
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
    monthly,
    tasksToday: tasks.data ?? [],
    debts: (debts.data ?? []).map((d) => ({
      id: d.id,
      person: d.person,
      amount: fx(Number(d.amount), d.currency),
      direction: d.direction,
      dueDate: d.due_date,
    })),
    somedayCount: items.filter((i) => !i.done).length,
    somedayDone: items.filter((i) => i.done).length,
  };
}

function demoData(
  currency: Currency,
  fx: (amount: number, from: Currency) => number,
): DashboardData {
  const now = new Date();
  const inDays = (n: number) =>
    toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  const expenses = [41, 38, 45, 39, 47, 52, 49, 44, 50, 53, 48, 46];
  const incomes = [70, 70, 72, 70, 75, 75, 78, 75, 80, 80, 82, 85];
  const k = (n: number) => fx(n * 1000, "KGS");

  return {
    currency,
    income: k(85),
    expense: k(46.2),
    prevIncome: k(82),
    prevExpense: k(48),
    byCategory: [
      { name: "Дом", amount: k(16.5) },
      { name: "Еда", amount: k(11.2) },
      { name: "Транспорт", amount: k(6.4) },
      { name: "Развлечения", amount: k(5.1) },
      { name: "Здоровье", amount: k(4) },
      { name: "Другое", amount: k(3) },
    ],
    monthly: MONTHS_SHORT.map((month, i) => ({
      month,
      income: i <= now.getMonth() ? k(incomes[i]) : 0,
      expense: i <= now.getMonth() ? k(expenses[i]) : 0,
      current: i === now.getMonth(),
    })),
    tasksToday: [
      { id: "1", title: "Оплатить квартплату", urgent: true, important: true, done: true },
      { id: "2", title: "Подготовить отчёт", urgent: true, important: true, done: true },
      { id: "3", title: "Позвонить в автосервис", urgent: true, important: false, done: false },
      { id: "4", title: "Прочитать 30 страниц книги", urgent: false, important: true, done: false },
    ],
    debts: [
      { id: "1", person: "Эрлан", amount: k(5), direction: "owed_to_me", dueDate: inDays(2) },
      { id: "2", person: "Кредитная карта", amount: fx(250, "USD"), direction: "i_owe", dueDate: inDays(6) },
      { id: "3", person: "Айгерим", amount: k(1.5), direction: "i_owe", dueDate: inDays(12) },
    ],
    somedayCount: 37,
    somedayDone: 12,
  };
}
