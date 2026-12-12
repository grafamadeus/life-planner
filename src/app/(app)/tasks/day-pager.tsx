"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { addDays } from "@/lib/format";

/*
 * Карточка дня, которую можно листать как карусель:
 * свайп вправо — слева выезжает вчерашний день, свайп влево — завтрашний.
 * На компьютере — стрелки (кнопки внутри карточки), клавиши ← → и горизонтальная прокрутка тачпада.
 *
 * Рисуются три карточки подряд: [слева | текущая | справа]. Лента сдвигается пальцем,
 * после отпускания доезжает до соседней карточки, и в тот же кадр без анимации
 * выбранный день меняется, а лента возвращается в центр — шва не видно.
 */

const GAP = 16; // px, как gap-4 между карточками
const DURATION = 380; // ms
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

type Slide = { dir: 1 | -1; date: string };

export type DayPagerApi = { go: (date: string) => void; step: (dir: 1 | -1) => void };

export function DayPager({
  selected,
  onChange,
  keyboard,
  render,
  apiRef,
  className = "",
  style,
}: {
  selected: string;
  /** Вызывается, когда карточка доехала до нового дня. */
  onChange: (date: string) => void;
  /** Слушать стрелки на клавиатуре (выключить, пока открыта модалка). */
  keyboard: boolean;
  render: (date: string, active: boolean) => React.ReactNode;
  apiRef?: React.RefObject<DayPagerApi | null>;
  className?: string;
  style?: React.CSSProperties;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLDivElement>(null);
  const [dx, setDx] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [slide, setSlide] = useState<Slide | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const busy = useRef(false);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    t: number;
    active: boolean;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);

  const left = slide?.dir === -1 ? slide.date : addDays(selected, -1);
  const right = slide?.dir === 1 ? slide.date : addDays(selected, 1);

  const width = () => viewport.current?.clientWidth ?? 0;

  const slideRef = useRef<Slide | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Доехали: фиксируем новый день и в тот же кадр без анимации возвращаем ленту в центр.
  const finish = useCallback(() => {
    clearTimeout(timer.current);
    if (!busy.current) return;
    busy.current = false;
    const target = slideRef.current;
    slideRef.current = null;
    setAnimating(false);
    setSlide(null);
    setDx(0);
    if (target) onChangeRef.current(target.date);
  }, []);

  const animateTo = useCallback(
    (target: Slide | null) => {
      busy.current = true;
      slideRef.current = target;
      setAnimating(true);
      setSlide(target);
      setDx(target ? -target.dir * (width() + GAP) : 0);
      // Страховка, если transitionend не придёт (вкладка в фоне, сдвиг нулевой).
      clearTimeout(timer.current);
      timer.current = setTimeout(finish, DURATION + 120);
    },
    [finish],
  );

  function onTransitionEnd(e: React.TransitionEvent) {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
    finish();
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = useCallback(
    (date: string) => {
      if (busy.current || date === selected) return;
      const dir = date > selected ? 1 : -1;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        onChangeRef.current(date);
        return;
      }
      animateTo({ dir, date });
    },
    [selected, animateTo],
  );
  const step = useCallback((dir: 1 | -1) => go(addDays(selected, dir)), [go, selected]);

  useEffect(() => {
    if (apiRef) apiRef.current = { go, step };
  }, [apiRef, go, step]);

  // Клавиатура: ← и → листают дни, если фокус не в поле ввода.
  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      step(e.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, step]);

  // Горизонтальная прокрутка тачпада: один жест — один день.
  // Слушатель не пассивный, чтобы браузер не воспринял жест как «назад».
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let acc = 0;
    let locked = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      clearTimeout(timer);
      timer = setTimeout(() => {
        acc = 0;
        locked = false;
      }, 180);
      if (locked) return;
      acc += e.deltaX;
      if (Math.abs(acc) > 50) {
        locked = true;
        step(acc > 0 ? 1 : -1);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(timer);
    };
  }, [step]);

  // Высота следует за текущей карточкой (на телефоне), с плавным переходом.
  useLayoutEffect(() => {
    const el = current.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // --- Свайп пальцем ---
  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === "mouse" || busy.current || drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, active: false, moved: false };
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const mx = e.clientX - d.x;
    const my = e.clientY - d.y;
    if (!d.active) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) {
        drag.current = null; // вертикальная прокрутка страницы
        return;
      }
      if (Math.abs(mx) < 8) return;
      d.active = true;
      d.moved = true;
      d.x = e.clientX; // без рывка на пороге
      d.t = e.timeStamp;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }
    setDx(mx);
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.active) return;
    suppressClick.current = d.moved;
    const mx = e.clientX - d.x;
    const velocity = mx / Math.max(1, e.timeStamp - d.t); // px/ms
    const far = Math.abs(mx) > width() * 0.22;
    const flick = Math.abs(velocity) > 0.35 && Math.abs(mx) > 24;
    if (mx !== 0 && (far || flick)) {
      const dir = mx < 0 ? 1 : -1;
      animateTo({ dir, date: addDays(selected, dir) });
    } else if (mx !== 0) {
      animateTo(null);
    }
  }

  function onPointerCancel(e: React.PointerEvent) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.active) animateTo(null);
  }

  return (
    <div
      ref={viewport}
      className={`relative overflow-hidden rounded-[28px] transition-[height] duration-300 xl:h-auto! ${className}`}
      style={{
        ...style,
        height: height ?? undefined,
        touchAction: "pan-y",
        overscrollBehaviorX: "none",
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          suppressClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        className="flex h-full items-start xl:items-stretch"
        style={{
          gap: GAP,
          transform: `translate3d(calc(-100% - ${GAP}px + ${dx}px), 0, 0)`,
          transition: animating ? `transform ${DURATION}ms ${EASE}` : "none",
          willChange: "transform",
        }}
        onTransitionEnd={onTransitionEnd}
      >
        <Panel>{render(left, false)}</Panel>
        <Panel ref={current} active>
          {render(selected, true)}
        </Panel>
        <Panel>{render(right, false)}</Panel>
      </div>
    </div>
  );
}

function Panel({
  active = false,
  ref,
  children,
}: {
  active?: boolean;
  ref?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={ref}
      aria-hidden={!active}
      inert={!active}
      className="flex w-full shrink-0 self-start xl:self-stretch"
    >
      {children}
    </div>
  );
}
