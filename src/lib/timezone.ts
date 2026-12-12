/**
 * Часовой пояс пользователя. Браузер сообщает свой пояс (cookie `tz`, см. TimeZoneSync),
 * и «сегодня», текущий месяц и даты новых записей считаются по нему, а не по времени сервера (UTC).
 */
export const TZ_COOKIE = "tz";
export const DEFAULT_TZ = "Asia/Bishkek";

export function isTimeZone(value: string | undefined | null): value is string {
  if (!value) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/**
 * Текущее время на часах в поясе `tz`, в виде обычного Date: getFullYear/getMonth/getDate
 * возвращают число и месяц этого пояса, где бы ни работал сервер.
 */
export function nowIn(tz: string, at = new Date()): Date {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(at)
      .map((p) => [p.type, Number(p.value)]),
  );
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

/** Сегодняшняя дата YYYY-MM-DD в поясе `tz`. */
export function todayIn(tz: string, at = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(at);
}
