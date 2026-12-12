import { toISODate } from "@/lib/format";
import { userNow } from "@/lib/timezone-server";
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
  const now = await userNow();
  const today = toISODate(now);
  const tomorrow = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const [finance, tasks, folders] = await Promise.all([
    getFinanceOverview(now),
    taskStore().listByDate(today, tomorrow),
    somedayStore().listFolders(),
  ]);
  const tasksToday = tasks.map(({ id, title, urgent, important, done }) => ({
    id,
    title,
    urgent,
    important,
    done,
  }));

  return {
    ...finance,
    tasksToday,
    somedayCount: folders.reduce((s, f) => s + f.open, 0),
    somedayDone: folders.reduce((s, f) => s + f.done, 0),
  };
}
