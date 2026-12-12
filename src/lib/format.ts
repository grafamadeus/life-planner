export type Currency = "KGS" | "USD";

const num = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

export function formatMoney(value: number, currency: Currency) {
  const sign = value < 0 ? "−" : "";
  const abs = num.format(Math.abs(Math.round(value)));
  return currency === "USD" ? `${sign}$${abs}` : `${sign}${abs} сом`;
}

/** Короткая запись для осей графиков: 45k, 1.2M */
export function formatCompact(value: number, currency: Currency) {
  const abs = Math.abs(value);
  const short =
    abs >= 1_000_000
      ? `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
      : abs >= 1000
        ? `${Math.round(value / 1000)}k`
        : String(Math.round(value));
  return currency === "USD" ? `$${short}` : short;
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
  const s = d.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1).replace(" г.", "");
}

export const MONTHS_SHORT = [
  "Янв", "Фев", "Мар", "Апр", "Май", "Июн",
  "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек",
];

/** Сдвиг даты YYYY-MM-DD на n дней (по календарю, без часовых поясов). */
export function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  return toISODate(new Date(y, m - 1, d + n));
}
