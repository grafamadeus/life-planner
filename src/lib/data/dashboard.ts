import { isDemo } from "@/lib/env";
import { toISODate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getFinanceOverview, type FinanceOverview } from "./finance";

export type { CategorySlice, MonthPoint } from "./finance";

export type DashboardTask = {
  id: string;
  title: string;
  urgent: boolean;
  important: boolean;
  done: boolean;
};

export type DashboardData = FinanceOverview & {
  tasksToday: DashboardTask[];
  somedayCount: number;
  somedayDone: number;
};

export async function getDashboardData(): Promise<DashboardData> {
  const finance = await getFinanceOverview(new Date());
  finance.debts = finance.debts.slice(0, 5);

  if (isDemo) {
    // Задачи и «Когда-нибудь» появятся в шагах 3 и 4, пока примерные данные.
    return {
      ...finance,
      tasksToday: [
        { id: "1", title: "Оплатить квартплату", urgent: true, important: true, done: true },
        { id: "2", title: "Подготовить отчёт", urgent: true, important: true, done: true },
        { id: "3", title: "Позвонить в автосервис", urgent: true, important: false, done: false },
        { id: "4", title: "Прочитать 30 страниц книги", urgent: false, important: true, done: false },
      ],
      somedayCount: 37,
      somedayDone: 12,
    };
  }

  const supabase = await createClient();
  const [tasks, someday] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, urgent, important, done")
      .eq("due_date", toISODate(new Date()))
      .order("done")
      .order("created_at"),
    supabase.from("someday_items").select("done"),
  ]);
  const items = someday.data ?? [];

  return {
    ...finance,
    tasksToday: tasks.data ?? [],
    somedayCount: items.filter((i) => !i.done).length,
    somedayDone: items.filter((i) => i.done).length,
  };
}
