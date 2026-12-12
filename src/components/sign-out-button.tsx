"use client";

import { LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const EASE = "ease-[cubic-bezier(0.2,0.8,0.2,1)]";
const DURATION = 280;

/**
 * Кнопка «Выйти» с подтверждением. На телефоне окно выезжает снизу,
 * на компьютере появляется по центру. Плавно открывается и закрывается.
 */
export function SignOutButton() {
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const open = () => {
    setMounted(true);
    // Два кадра, чтобы браузер успел нарисовать начальное состояние и анимация сработала
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
  };

  const close = () => {
    if (leaving) return;
    setShown(false);
    setTimeout(() => {
      setMounted(false);
      triggerRef.current?.focus();
    }, DURATION);
  };

  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mounted]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title="Выйти"
        aria-label="Выйти"
        onClick={open}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-muted transition hover:text-ink active:scale-95"
      >
        <LogOut size={17} />
      </button>

      {mounted &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
            <div
              onClick={close}
              className={`absolute inset-0 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 ${
                shown ? "opacity-100" : "opacity-0"
              }`}
            />
            <div
              role="alertdialog"
              aria-modal
              aria-labelledby="signout-title"
              aria-describedby="signout-text"
              className={`relative w-full rounded-t-[28px] bg-paper p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center shadow-2xl transition-all duration-300 sm:max-w-sm sm:rounded-[28px] sm:pb-6 ${EASE} ${
                shown
                  ? "translate-y-0 scale-100 opacity-100"
                  : "translate-y-8 scale-[0.97] opacity-0"
              }`}
            >
              <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-stone sm:hidden" />
              <div
                className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-canvas transition-transform delay-100 duration-500 ${EASE} ${
                  shown ? "rotate-0 scale-100" : "-rotate-12 scale-50"
                }`}
              >
                <LogOut size={22} />
              </div>
              <h2 id="signout-title" className="text-xl font-semibold">
                Выйти из аккаунта?
              </h2>
              <p id="signout-text" className="mt-2 text-sm text-muted">
                Вы уверены, что хотите выйти? Чтобы вернуться, нужно будет снова войти через Google.
              </p>

              <form
                action="/auth/signout"
                method="post"
                onSubmit={() => setLeaving(true)}
                className="mt-6 flex flex-col-reverse gap-2 sm:flex-row"
              >
                <button
                  ref={cancelRef}
                  type="button"
                  onClick={close}
                  disabled={leaving}
                  className="flex-1 rounded-full bg-canvas px-5 py-3 text-sm font-medium transition hover:bg-stone/60 active:scale-[0.98] disabled:opacity-50"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={leaving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper transition hover:bg-ink/85 active:scale-[0.98] disabled:opacity-80"
                >
                  {leaving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-paper/30 border-t-paper" />
                      Выходим…
                    </>
                  ) : (
                    "Выйти"
                  )}
                </button>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
