import { Card } from "@/components/card";
import { Topbar } from "@/components/topbar";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Задачи · Life Planner" };

export default async function Page() {
  const user = await getCurrentUser();
  return (
    <>
      <Topbar user={user!} title="Задачи" />
      <Card>
        <p className="text-sm text-slate-600">Календарь с задачами на каждый день и матрица из четырёх квадрантов «срочно / важно».</p>
        <p className="mt-2 text-xs text-slate-400">Раздел появится на шаге 3 плана.</p>
      </Card>
    </>
  );
}
