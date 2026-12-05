"use client";

import { CalendarDays, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DayPicker } from "react-day-picker";
import { ru } from "react-day-picker/locale";
import { toISODate } from "@/lib/format";

/** "2026-12-05" → Date в местном времени (без сдвига часового пояса). */
function parse(v: string | null | undefined) {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function label(d: Date) {
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

/**
 * Поле даты со своим календарём вместо системного <input type="date">:
 * одинаково выглядит в любом браузере и на старых телефонах.
 * Значение уходит в форму скрытым полем name в формате YYYY-MM-DD.
 * На телефоне календарь выезжает снизу, на компьютере появляется под полем.
 */
export function DateField({
  name,
  defaultValue,
  placeholder = "Выбрать дату",
  clearable = false,
  ariaLabel,
}: {
  name: string;
  defaultValue?: string | null;
  placeholder?: string;
  /** Можно оставить пустым (например, «Вернуть до») */
  clearable?: boolean;
  ariaLabel?: string;
}) {
  const [value, setValue] = useState<Date | undefined>(() => parse(defaultValue));
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState<Date>(() => value ?? new Date());
  const [pos, setPos] = useState<{ top: number; left: number; up: boolean } | null>(null);
  const [mobile, setMobile] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  const toggle = () => {
    if (!open) setMonth(value ?? new Date());
    setOpen((o) => !o);
  };

  // Позиция под полем (или над ним, если снизу не хватает места).
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const isMobile = window.innerWidth < 640;
      setMobile(isMobile);
      const r = button.current?.getBoundingClientRect();
      if (!r || isMobile) return setPos(null);
      const W = 312;
      const H = pop.current?.offsetHeight ?? 380;
      const up = r.bottom + 8 + H > window.innerHeight && r.top - 8 - H > 0;
      setPos({
        top: up ? r.top - 8 - H : r.bottom + 8,
        left: Math.max(8, Math.min(r.left, window.innerWidth - W - 8)),
        up,
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  // Закрытие по клику мимо и по Esc (Esc не закрывает окно с формой).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!pop.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const pick = (d: Date | undefined) => {
    if (!d) return; // повторный клик по выбранному дню ничего не сбрасывает
    setValue(d);
    close();
  };

  const today = new Date();

  const calendar = (
    <div
      ref={pop}
      role="dialog"
      aria-label="Календарь"
      className={
        mobile
          ? "sheet-in fixed inset-x-0 bottom-0 z-[60] rounded-t-[28px] bg-paper px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-2xl"
          : "fade-in fixed z-[60] w-[312px] rounded-[24px] bg-paper p-3 shadow-[0_12px_40px_rgb(0_0_0/0.16)] ring-1 ring-ink/5"
      }
      style={!mobile && pos ? { top: pos.top, left: pos.left } : mobile ? undefined : { visibility: "hidden" }}
    >
      <DayPicker
        mode="single"
        locale={ru}
        weekStartsOn={1}
        selected={value}
        onSelect={pick}
        month={month}
        onMonthChange={setMonth}
        showOutsideDays
        fixedWeeks
        autoFocus
        className="lp-cal"
      />
      <div className="mt-2 flex gap-2 border-t border-dashed border-ink/10 pt-3">
        <button
          type="button"
          onClick={() => pick(today)}
          className="flex-1 rounded-full bg-canvas py-2.5 text-sm font-medium transition hover:bg-stone"
        >
          Сегодня
        </button>
        {clearable && value && (
          <button
            type="button"
            onClick={() => {
              setValue(undefined);
              close();
            }}
            className="flex-1 rounded-full bg-canvas py-2.5 text-sm font-medium text-muted transition hover:bg-stone hover:text-ink"
          >
            Без даты
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="relative">
      <input type="hidden" name={name} value={value ? toISODate(value) : ""} />
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`field flex items-center gap-2 text-left ${open ? "shadow-[0_0_0_2px_var(--color-ink)]" : ""}`}
      >
        <CalendarDays size={16} className="shrink-0 text-muted" />
        <span className={`min-w-0 flex-1 truncate ${value ? "" : "text-muted"}`}>
          {value ? label(value) : placeholder}
        </span>
        {clearable && value && (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Убрать дату"
            onClick={(e) => {
              e.stopPropagation();
              setValue(undefined);
              setOpen(false);
            }}
            className="-my-1 -mr-1 rounded-full p-1 text-muted transition hover:bg-stone hover:text-ink"
          >
            <X size={14} />
          </span>
        )}
      </button>
      {open && (
        <>
          {mobile &&
            createPortal(
              <div className="fade-in fixed inset-0 z-[59] bg-ink/30" onClick={() => setOpen(false)} />,
              document.body,
            )}
          {createPortal(calendar, document.body)}
        </>
      )}
    </div>
  );
}
