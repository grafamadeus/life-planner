import { isDemo } from "@/lib/env";
import { monthBounds, toISODate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type CategorySlice = { name: string; color: string; amount: number };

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
  income: number;
  expense: number;
  byCategory: CategorySlice[];
  tasksToday: DashboardTask[];
  debts: DashboardDebt[];
  somedayCount: number;
};

export async function getDashboardData(): Promise<DashboardData> {
  if (isDemo) return demoData();

  const supabase = await createClient();
  const { start, end } = monthBounds();
  const today = toISODate(new Date());

  const [tx, tasks, debts, someday] = await Promise.all([
    supabase
      .from("transactions")
      .select(
        "amount, kind, subcategory:subcategories(category:categories(name, color))",
      )
      .gte("occurred_on", start)
      .lt("occurred_on", end),
    supabase
      .from("tasks")
      .select("id, title, urgent, important, done")
      .eq("due_date", today)
      .order("done")
      .order("created_at"),
    supabase
      .from("debts")
      .select("id, person, amount, direction, due_date")
      .eq("settled", false)
      .order("due_date", { ascending: true, nullsFirst: false })
      .limit(5),
    supabase
      .from("someday_items")
      .select("id", { count: "exact", head: true })
      .eq("done", false),
  ]);

  let income = 0;
  let expense = 0;
  const slices = new Map<string, CategorySlice>();

  type TxRow = {
    amount: number;
    kind: "income" | "expense";
    subcategory: { category: { name: string; color: string } | null } | null;
  };

  for (const row of (tx.data ?? []) as unknown as TxRow[]) {
    const amount = Number(row.amount);
    if (row.kind === "income") {
      income += amount;
      continue;
    }
    expense += amount;
    const cat = row.subcategory?.category ?? {
      name: "Без категории",
      color: "#94a3b8",
    };
    const slice = slices.get(cat.name) ?? { ...cat, amount: 0 };
    slice.amount += amount;
    slices.set(cat.name, slice);
  }

  return {
    income,
    expense,
    byCategory: [...slices.values()].sort((a, b) => b.amount - a.amount),
    tasksToday: tasks.data ?? [],
    debts: (debts.data ?? []).map((d) => ({
      id: d.id,
      person: d.person,
      amount: Number(d.amount),
      direction: d.direction,
      dueDate: d.due_date,
    })),
    somedayCount: someday.count ?? 0,
  };
}

function demoData(): DashboardData {
  const d = new Date();
  const inDays = (n: number) =>
    toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
  return {
    income: 650000,
    expense: 412500,
    byCategory: [
      { name: "Дом", color: "#6366f1", amount: 145000 },
      { name: "Еда", color: "#22c55e", amount: 98000 },
      { name: "Транспорт", color: "#f59e0b", amount: 54000 },
      { name: "Развлечения", color: "#ec4899", amount: 41500 },
      { name: "Здоровье", color: "#06b6d4", amount: 38000 },
      { name: "Другое", color: "#94a3b8", amount: 36000 },
    ],
    tasksToday: [
      { id: "1", title: "Оплатить квартплату", urgent: true, important: true, done: true },
      { id: "2", title: "Подготовить отчёт", urgent: true, important: true, done: false },
      { id: "3", title: "Позвонить в автосервис", urgent: true, important: false, done: false },
      { id: "4", title: "Прочитать 30 страниц книги", urgent: false, important: true, done: false },
    ],
    debts: [
      { id: "1", person: "Ерлан", amount: 20000, direction: "owed_to_me", dueDate: inDays(2) },
      { id: "2", person: "Банк (кредитка)", amount: 85000, direction: "i_owe", dueDate: inDays(6) },
      { id: "3", person: "Айгерим", amount: 5000, direction: "i_owe", dueDate: inDays(12) },
    ],
    somedayCount: 37,
  };
}
