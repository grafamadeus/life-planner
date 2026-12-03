import { Card } from "@/components/card";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Задачи · Life Planner" };

export default function Page() {
  return (
    <>
      <PageHeader title="Задачи" />
      <Card index={1}>
        <p className="max-w-xl">Календарь с задачами на каждый день и матрица из четырёх квадрантов «срочно / важно».</p>
        <p className="mt-2 text-sm text-muted">Раздел появится на шаге 3 плана.</p>
      </Card>
    </>
  );
}
