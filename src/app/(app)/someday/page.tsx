import { Card } from "@/components/card";
import { Topbar } from "@/components/topbar";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Когда-нибудь · Life Planner" };

export default async function Page() {
  const user = await getCurrentUser();
  return (
    <>
      <Topbar user={user!} title="Когда-нибудь" />
      <Card>
        <p className="text-sm text-slate-600">Папки и карточки для всего, что хочется когда-нибудь сделать, посмотреть или купить</p>
        <p className="mt-2 text-xs text-slate-400">Раздел появится на шаге  с файлами, скриншотами и ссылками.:4 плана.</p>
      </Card>
    </>
  );
}
