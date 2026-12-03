// Валюта по умолчанию. Позже станет настройкой пользователя.
export const CURRENCY = "KZT";

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: CURRENCY,
  currencyDisplay: "narrowSymbol",
  maximumFractionDigits: 0,
});

export function formatMoney(value: number) {
  return money.format(value);
}

export function formatDate(iso: string, opts?: Intl.DateTimeFormatOptions) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(
    "ru-RU",
    opts ?? { day: "numeric", month: "long" },
  );
}

/** YYYY-MM-DD в локальном времени */
export function toISODate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function monthBounds(d = new Date()) {
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return { start: toISODate(start), end: toISODate(end) };
}

export function monthName(d = new Date()) {
  return d.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
}
