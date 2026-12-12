"use client";

import { X } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const CloseCtx = createContext<() => void>(() => {});

/** Закрыть окно изнутри формы после успешного сохранения. */
export function useCloseModal() {
  return useContext(CloseCtx);
}

/**
 * Окно поверх страницы. На телефоне выезжает снизу, на компьютере
 * появляется по центру. Закрывается по Esc, крестику и клику по фону.
 */
export function Modal({
  trigger,
  title,
  children,
  wide = false,
  open: controlledOpen,
  onClose,
}: {
  trigger?: (open: () => void) => React.ReactNode;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
  /** Управляемый режим: окно открыто, пока open = true */
  open?: boolean;
  onClose?: () => void;
}) {
  const [innerOpen, setInnerOpen] = useState(false);
  const controlled = controlledOpen !== undefined;
  const open = controlled ? controlledOpen : innerOpen;
  const setOpen = (v: boolean) => {
    if (controlled) {
      if (!v) onClose?.();
    } else setInnerOpen(v);
  };
  const close = () => setOpen(false);

  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {trigger?.(() => setOpen(true))}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
            <div
              className="fade-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]"
              onClick={close}
            />
            <div
              role="dialog"
              aria-modal
              aria-label={title}
              className={`sheet-in relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[28px] bg-paper p-6 shadow-2xl sm:rounded-[28px] ${
                wide ? "sm:max-w-2xl" : "sm:max-w-md"
              }`}
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-semibold">{title}</h2>
                <button
                  onClick={close}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-muted transition hover:text-ink"
                  aria-label="Закрыть"
                >
                  <X size={16} />
                </button>
              </div>
              <CloseCtx.Provider value={close}>{children}</CloseCtx.Provider>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
