import { toISODate } from "@/lib/format";
import { getFinanceOverview, type FinanceOverview } from "./finance";
import { somedayStore, taskStore } from "./store";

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

  const folders = await somedayStore().listFolders();

  return {
    ...finance,
    tasksToday,
    somedayCount: folders.reduce((s, f) => s + f.open, 0),
    somedayDone: folders.reduce((s, f) => s + f.done, 0),
  };
}
