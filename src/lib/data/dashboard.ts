import { isDemo } from "@/lib/env";
import { toISODate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getFinanceOverview, type FinanceOverview } from "./finance";
import { taskStore } from "./store";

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
  const today = toISODate(new Date());
  const tomorrow = toISODate(new Date(Date.now() + 86_400_000));
  const [finance, tasks] = await Promise.all([
    getFinanceOverview(new Date()),
    taskStore().listByDate(today, tomorrow),
  ]);
  finance.debts = finance.debts.slice(0, 5);
  const tasksToday = tasks.map(({ id, title, urgent, important, done }) => ({
    id,
    title,
    urgent,
    important,
    done,
  }));

  if (isDemo) {
    // «Когда-нибудь» появится в шаге 4, пока примерные цифры.
    return { ...finance, tasksToday, somedayCount: 37, somedayDone: 12 };
  }

  const supabase = await createClient();
  const { data } = await supabase.from("someday_items").select("done");
  const items = data ?? [];

  return {
    ...finance,
    tasksToday,
    somedayCount: items.filter((i) => !i.done).length,
    somedayDone: items.filter((i) => i.done).length,
  };
}
