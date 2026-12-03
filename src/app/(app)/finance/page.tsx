import { Card } from "@/components/card";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Финансы · Life Planner" };

export default function Page() {
  return (
    <>
      <PageHeader title="Финансы" withCurrency />
      <Card index={1}>
        <p className="max-w-xl">Доходы и расходы по подкатегориям, круговая диаграмма трат в %, график по месяцам и долги с датой возврата.</p>
        <p className="mt-2 text-sm text-muted">Раздел появится на шаге 2 плана.</p>
      </Card>
    </>
  );
}
