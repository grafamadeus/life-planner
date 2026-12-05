"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, createContext, useContext, useEffect, useState } from "react";
import { Loader, currentLoader, nextLoader } from "./loader";

/*
 * Мгновенный отклик меню: по клику кнопка вкладки сразу становится активной,
 * а вместо старой страницы показывается лоадер, пока сервер готовит новую.
 */

/*
 * mode "page": переход в другой раздел, старая страница прячется, на её месте лоадер.
 * mode "overlay": смена месяца внутри раздела, страница остаётся под полупрозрачным слоем с лоадером.
 */
type Mode = "page" | "overlay";
type Pending = { href: string; from: string; variant: number; mode: Mode } | null;

const Ctx = createContext<{
  pendingHref: string | null;
  mode: Mode;
  variant: number;
  start: (href: string, e: React.MouseEvent, mode?: Mode) => void;
}>({ pendingHref: null, mode: "page", variant: 0, start: () => {} });

export function NavPendingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [search, setSearch] = useState<string | null>(null);
  const url = search ? `${pathname}?${search}` : pathname;
  const [pending, setPending] = useState<Pending>(null);
  // Как только адрес сменился, ожидание закончено: состояние вычисляется, а не сбрасывается эффектом.
  const active = pending && pending.from === url ? pending : null;

  function start(href: string, e: React.MouseEvent, mode: Mode = "page") {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const here = window.location.pathname + window.location.search;
    if (href === here || (mode === "page" && href === pathname)) return;
    setPending({ href, from: here, variant: nextLoader(), mode });
  }

  return (
    <Ctx.Provider
      value={{ pendingHref: active?.href ?? null, mode: active?.mode ?? "page", variant: active?.variant ?? 0, start }}
    >
      <Suspense fallback={null}>
        <SearchWatcher onChange={setSearch} />
      </Suspense>
      {children}
    </Ctx.Provider>
  );
}

/** Следит за ?month=… (useSearchParams нужен Suspense, поэтому отдельно). */
function SearchWatcher({ onChange }: { onChange: (s: string) => void }) {
  const search = useSearchParams().toString();
  useEffect(() => onChange(search), [search, onChange]);
  return null;
}

export const useNavPending = () => useContext(Ctx);

/** Содержимое страницы; пока идёт переход по меню, на его месте лоадер. */
export function PageArea({ children }: { children: React.ReactNode }) {
  const { pendingHref, mode, variant } = useNavPending();
  if (pendingHref && mode === "overlay") {
    return (
      <div className="relative">
        <div className="pointer-events-none select-none opacity-40 blur-[2px] transition">{children}</div>
        <div
          role="status"
          aria-label="Загрузка"
          className="fade-in absolute inset-0 z-30"
        >
          <div className="sticky top-[30vh] flex justify-center pt-24">
            <Loader variant={variant} />
          </div>
        </div>
      </div>
    );
  }
  return (
    <>
      {pendingHref && <PageLoader variant={variant} />}
      <div className={pendingHref ? "hidden" : undefined}>{children}</div>
    </>
  );
}

/**
 * Ссылка с мгновенным откликом. Внутри раздела (соседний месяц) заранее подгружает
 * страницу целиком и по клику накрывает текущую слоем с лоадером. В другой раздел
 * (mode="page") ведёт себя как меню: вкладка сразу активна, вместо страницы лоадер.
 */
export function PendingLink({
  href,
  children,
  mode = "overlay",
  ...rest
}: {
  href: string;
  children: React.ReactNode;
  /** "page" — переход в другой раздел (как по меню), "overlay" — внутри раздела */
  mode?: Mode;
} & Omit<React.ComponentProps<typeof Link>, "href" | "onClick">) {
  const { start } = useNavPending();
  return (
    <Link href={href} prefetch={mode === "overlay" ? true : undefined} onClick={(e) => start(href, e, mode)} {...rest}>
      {children}
    </Link>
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
