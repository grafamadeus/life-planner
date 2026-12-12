"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect } from "react";
import { TZ_COOKIE } from "@/lib/timezone";

const TodayContext = createContext<string | null>(null);

/**
 * Сообщает серверу часовой пояс браузера (cookie `tz`) и перерисовывает страницу,
 * если пояс поменялся (первый заход, поездка) или за время, пока вкладка была открыта,
 * наступил новый день. Заодно раздаёт клиентским компонентам «сегодня» с сервера.
 */
export function TimeZoneProvider({ today, children }: { today: string; children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return;
    const current = document.cookie
      .split("; ")
      .find((c) => c.startsWith(`${TZ_COOKIE}=`))
      ?.slice(TZ_COOKIE.length + 1);
    if (current && decodeURIComponent(current) === tz) return;
    document.cookie = `${TZ_COOKIE}=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [router]);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const now = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
      if (now !== today) router.refresh();
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [today, router]);

  return <TodayContext.Provider value={today}>{children}</TodayContext.Provider>;
}

/** Сегодняшняя дата пользователя (YYYY-MM-DD), одинаковая на сервере и в браузере. */
export function useToday(): string {
  const today = useContext(TodayContext);
  if (today) return today;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
