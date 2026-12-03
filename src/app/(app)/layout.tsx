import { redirect } from "next/navigation";
import { BottomNav, TopNav } from "@/components/top-nav";
import { getCurrentUser } from "@/lib/auth";
import { isDemo } from "@/lib/env";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto min-h-screen max-w-[1440px] px-4 pb-28 pt-5 sm:px-8 md:pb-10">
      <TopNav user={user} demo={isDemo} />
      <main className="mt-8">{children}</main>
      <BottomNav />
    </div>
  );
}
