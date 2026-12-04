import { PageHeader } from "@/components/page-header";
import { getCurrentUser } from "@/lib/auth";
import { somedayStore } from "@/lib/data/store";
import { SomedayBoard } from "./board";

export const metadata = { title: "Когда-нибудь · Life Planner" };

export default async function SomedayPage() {
  const store = somedayStore();
  const [user, folders, items] = await Promise.all([
    getCurrentUser(),
    store.listFolders(),
    store.listItems(),
  ]);

  return (
    <>
      <PageHeader
        title="Когда-нибудь"
        center={
          <span className="text-sm text-muted">
            Всё, что хочется однажды посмотреть, купить или сделать
          </span>
        }
      />
      <SomedayBoard folders={folders} items={items} userId={user!.id} />
    </>
  );
}
