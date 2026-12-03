import { Card } from "@/components/card";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Когда-нибудь · Life Planner" };

export default function Page() {
  return (
    <>
      <PageHeader title="Когда-нибудь" />
      <Card index={1}>
        <p className="max-w-xl">Папки и карточки для всего, что хочется когда-нибудь сделать, посмотреть или купить</p>
        <p className="mt-2 text-sm text-muted">Раздел появится на шаге  с файлами, скриншотами и ссылками. плана.</p>
      </Card>
    </>
  );
}
