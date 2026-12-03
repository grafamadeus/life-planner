import { Card } from "@/components/card";
import { Topbar } from "@/components/topbar";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Финансы · Life Planner" };

export default async function Page() {
  const user = await getCurrentUser();
  return (
    <>
      <Topbar user={user!} title="Финансы" />
      <Card>
        <p className="text-sm text-slate-600">Доходы и расходы по подкатегориям, круговая диаграмма трат в %, график по месяцам и долги с датой возврата.</p>
        <p className="mt-2 text-xs text-slate-400">Раздел появится на шаге 2 плана.</p>
      </Card>
    </>
  );
}
