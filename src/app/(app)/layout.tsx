import { redirect } from "next/navigation";
import { MobileNav, Sidebar } from "@/components/sidebar";
import { getCurrentUser } from "@/lib/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-8 lg:pb-8">
          {children}
        </main>
        <MobileNav />
      </div>
    </>
  );
}
