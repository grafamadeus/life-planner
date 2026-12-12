import { redirect } from "next/navigation";
import { BottomNav, TopNav } from "@/components/top-nav";
import { getCurrentUser } from "@/lib/auth";
import { isDemo } from "@/lib/env";
import { NavPendingProvider, PageArea } from "@/components/nav-pending";
import { TimeZoneProvider } from "@/components/time-zone";
import { userToday } from "@/lib/timezone-server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const today = await userToday();

  return (
    <div className="mx-auto min-h-screen max-w-[1440px] px-4 pb-28 pt-5 sm:px-8 md:pb-10">
      <TimeZoneProvider today={today}>
      <NavPendingProvider>
        <TopNav user={user} demo={isDemo} />
        <main className="mt-8">
          <PageArea>{children}</PageArea>
        </main>
        <BottomNav />
      </NavPendingProvider>
      </TimeZoneProvider>
    </div>
  );
}
