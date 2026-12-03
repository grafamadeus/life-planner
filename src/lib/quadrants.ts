/** Матрица Эйзенхауэра: четыре квадранта по срочности и важности. */
export const QUADRANTS = [
  {
    key: "urgent-important",
    urgent: true,
    important: true,
    title: "Срочно и важно",
    hint: "Сделать сейчас",
    short: "Срочно · важно",
  },
  {
    key: "calm-important",
    urgent: false,
    important: true,
    title: "Важно, не срочно",
    hint: "Запланировать",
    short: "Важно",
  },
  {
    key: "urgent-minor",
    urgent: true,
    important: false,
    title: "Срочно, не важно",
    hint: "Сделать быстро или поручить",
    short: "Срочно",
  },
  {
    key: "calm-minor",
    urgent: false,
    important: false,
    title: "Не срочно и не важно",
    hint: "Когда будет время",
    short: "Потом",
  },
] as const;

export type QuadrantKey = (typeof QUADRANTS)[number]["key"];

export function quadrantOf(t: { urgent: boolean; important: boolean }) {
  return QUADRANTS.find((q) => q.urgent === t.urgent && q.important === t.important)!;
}
