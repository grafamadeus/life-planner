"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";
import { Loader, currentLoader, nextLoader } from "./loader";

/*
 * Мгновенный отклик меню: по клику кнопка вкладки сразу становится активной,
 * а вместо старой страницы показывается лоадер, пока сервер готовит новую.
 */

type Pending = { href: string; from: string; variant: number } | null;

const Ctx = createContext<{
  pendingHref: string | null;
  variant: number;
  start: (href: string, e: React.MouseEvent) => void;
}>({ pendingHref: null, variant: 0, start: () => {} });

export function NavPendingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [pending, setPending] = useState<Pending>(null);
  // Как только адрес сменился, ожидание закончено: состояние вычисляется, а не сбрасывается эффектом.
  const active = pending && pending.from === pathname ? pending : null;

  function start(href: string, e: React.MouseEvent) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href === pathname) return;
    setPending({ href, from: pathname, variant: nextLoader() });
  }

  return <Ctx.Provider value={{ pendingHref: active?.href ?? null, variant: active?.variant ?? 0, start }}>{children}</Ctx.Provider>;
}

export const useNavPending = () => useContext(Ctx);

/** Содержимое страницы; пока идёт переход по меню, на его месте лоадер. */
export function PageArea({ children }: { children: React.ReactNode }) {
  const { pendingHref, variant } = useNavPending();
  return (
    <>
      {pendingHref && <PageLoader variant={variant} />}
      <div className={pendingHref ? "hidden" : undefined}>{children}</div>
    </>
  );
}

export function PageLoader({ variant: given }: { variant?: number }) {
  // Без номера (loading.tsx) берёт лоадер последнего перехода.
  const [own] = useState(() => given ?? currentLoader());
  const variant = given ?? own;
  return (
    <div
      role="status"
      aria-label="Загрузка"
      className="fade-in flex min-h-[55vh] items-center justify-center"
    >
      <Loader variant={variant} />
    </div>
  );
}
