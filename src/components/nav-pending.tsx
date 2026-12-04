"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { Loader } from "./loader";

/*
 * Мгновенный отклик меню: по клику кнопка вкладки сразу становится активной,
 * а вместо старой страницы показывается лоадер, пока сервер готовит новую.
 */

type Pending = { href: string; from: string } | null;

const Ctx = createContext<{
  pendingHref: string | null;
  start: (href: string, e: React.MouseEvent) => void;
}>({ pendingHref: null, start: () => {} });

export function NavPendingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState<Pending>(null);
  // Как только адрес сменился, ожидание закончено: состояние вычисляется, а не сбрасывается эффектом.
  const pendingHref = pending && pending.from === pathname ? pending.href : null;

  function start(href: string, e: React.MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href === pathname) return;
    setPending({ href, from: pathname });
  }

  return <Ctx.Provider value={{ pendingHref, start }}>{children}</Ctx.Provider>;
}

export const useNavPending = () => useContext(Ctx);

/** Содержимое страницы; пока идёт переход по меню, на его месте лоадер. */
export function PageArea({ children }: { children: React.ReactNode }) {
  const { pendingHref } = useNavPending();
  return (
    <>
      {pendingHref && <PageLoader />}
      <div className={pendingHref ? "hidden" : undefined}>{children}</div>
    </>
  );
}

export function PageLoader() {
  return (
    <div
      role="status"
      aria-label="Загрузка"
      className="fade-in flex min-h-[55vh] items-center justify-center"
    >
      <Loader />
    </div>
  );
}
