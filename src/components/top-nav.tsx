"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import type { AppUser } from "@/lib/auth";
import { NAV } from "./nav";
import { useNavPending } from "./nav-pending";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Активная вкладка: та, на которую уже нажали, даже если страница ещё грузится. */
function useActive() {
  const pathname = usePathname();
  const { pendingHref, start } = useNavPending();
  const current = pendingHref ?? pathname;
  return { active: (href: string) => isActive(current, href), start };
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function TopNav({ user, demo }: { user: AppUser; demo: boolean }) {
  const { active: isOn, start } = useActive();

  return (
    <header className="flex items-center justify-between gap-4">
      <Link href="/" onClick={(e) => start("/", e)} className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-lg font-extrabold text-paper">
          L
        </div>
        <div className="leading-tight">
          <div className="font-semibold">Life Planner</div>
          <div className="text-xs text-muted">Деньги, задачи, планы</div>
        </div>
      </Link>

      <nav className="hidden items-center gap-1 rounded-full bg-paper p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] md:flex">
        {NAV.map(({ href, label }) => {
          const active = isOn(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={(e) => start(href, e)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition-colors duration-150 ${
                active ? "bg-ink text-paper" : "text-ink hover:bg-stone/50"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-2">
        {!demo && (
          <form action="/auth/signout" method="post">
            <button
              title="Выйти"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-muted transition hover:text-ink"
            >
              <LogOut size={17} />
            </button>
          </form>
        )}
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt={user.name}
            title={user.name}
            className="h-11 w-11 rounded-full object-cover ring-4 ring-paper"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            title={user.name}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-stone text-xs font-semibold ring-4 ring-paper"
          >
            {initials(user.name)}
          </div>
        )}
      </div>
    </header>
  );
}

export function BottomNav() {
  const { active: isOn, start } = useActive();

  return (
    <nav className="fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-full bg-ink p-1.5 shadow-xl md:hidden">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = isOn(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={(e) => start(href, e)}
            className={`flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 text-[10px] font-medium transition-colors ${
              active ? "bg-paper text-ink" : "text-paper/60"
            }`}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
