import { cookies, headers } from "next/headers";
import { DEFAULT_TZ, TZ_COOKIE, isTimeZone, nowIn, todayIn } from "./timezone";

/**
 * Пояс пользователя на сервере: сначала тот, что сообщил браузер (cookie),
 * при самом первом заходе — пояс по IP от Netlify, иначе Бишкек.
 */
export async function getTimeZone(): Promise<string> {
  const fromCookie = (await cookies()).get(TZ_COOKIE)?.value;
  if (isTimeZone(fromCookie)) return fromCookie;

  try {
    const geo = (await headers()).get("x-nf-geo");
    if (geo) {
      const tz = JSON.parse(Buffer.from(geo, "base64").toString("utf8"))?.timezone;
      if (isTimeZone(tz)) return tz;
    }
  } catch {
    // заголовка нет или он испорчен — берём пояс по умолчанию
  }
  return DEFAULT_TZ;
}

/** Сейчас по часам пользователя (см. nowIn). */
export async function userNow(): Promise<Date> {
  return nowIn(await getTimeZone());
}

/** Сегодняшняя дата пользователя, YYYY-MM-DD. */
export async function userToday(): Promise<string> {
  return todayIn(await getTimeZone());
}
