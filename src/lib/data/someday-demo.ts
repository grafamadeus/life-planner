import type { Attachment, SomedayFolder, SomedayItem, SomedayStore } from "./types";

/* Демо «Когда-нибудь» в памяти сервера. Файлы хранятся как data:-ссылки. */

type State = {
  folders: Omit<SomedayFolder, "open" | "done">[];
  items: SomedayItem[];
  seq: number;
};

const g = globalThis as unknown as { __demoSomeday?: State };

function seed(): State {
  const s: State = { folders: [], items: [], seq: 0 };
  const folders: [string, string][] = [
    ["Фильмы", "film"],
    ["Музыка", "music"],
    ["Игры", "gamepad-2"],
    ["Сайты", "globe"],
    ["Покупки", "shopping-bag"],
    ["Мечты", "star"],
    ["Дом", "home"],
    ["Машины", "car"],
  ];
  s.folders = folders.map(([name, icon], i) => ({ id: `f${i}`, name, icon }));
  const f = (n: string) => s.folders.find((x) => x.name === n)!.id;
  const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

  const items: Omit<SomedayItem, "id" | "attachments">[] = [
    {
      folderId: f("Фильмы"),
      title: "Интерстеллар",
      description: "Пересмотреть в хорошем качестве, лучше в кинотеатре на IMAX, если будет повторный показ.",
      links: [{ url: "https://www.imdb.com/title/tt0816692/", title: "Interstellar (2014)", description: "Команда исследователей путешествует через червоточину в космосе.", image: null, site: "imdb.com" }],
      done: false,
      createdAt: day(2),
    },
    { folderId: f("Фильмы"), title: "Сериал «Сёгун»", description: null, links: [], done: false, createdAt: day(5) },
    { folderId: f("Фильмы"), title: "Дюна: часть вторая", description: "Посмотрели с друзьями, 9/10.", links: [], done: true, createdAt: day(40) },
    { folderId: f("Музыка"), title: "Послушать новый альбом", description: "Целиком, в наушниках, без перемотки.", links: [{ url: "https://music.youtube.com/", title: "YouTube Music", description: null, image: null, site: "music.youtube.com" }], done: false, createdAt: day(1) },
    { folderId: f("Игры"), title: "Пройти Hollow Knight", description: "Осталось два босса и Белый дворец.", links: [], done: false, createdAt: day(12) },
    { folderId: f("Сайты"), title: "Почитать про Supabase Storage", description: null, links: [{ url: "https://supabase.com/docs/guides/storage", title: "Storage | Supabase Docs", description: "Храните и раздавайте файлы любого размера.", image: null, site: "supabase.com" }], done: false, createdAt: day(3) },
    { folderId: f("Покупки"), title: "Наушники с шумоподавлением", description: "Бюджет до $300. Сравнить три модели: посадка, время работы, качество микрофона для созвонов.", links: [], done: false, createdAt: day(7) },
    { folderId: f("Покупки"), title: "Кофемашина", description: null, links: [], done: true, createdAt: day(60) },
    { folderId: f("Мечты"), title: "Поездка на Иссык-Куль на неделю", description: "Летом, домик у воды, без ноутбука. Взять палатку на пару ночей в горах.", links: [], done: false, createdAt: day(20) },
    { folderId: f("Мечты"), title: "Выучить английский до B2", description: null, links: [], done: false, createdAt: day(30) },
    { folderId: f("Дом"), title: "Повесить полки в кабинете", description: null, links: [], done: false, createdAt: day(4) },
    { folderId: f("Машины"), title: "Сделать полировку и химчистку", description: null, links: [], done: false, createdAt: day(9) },
  ];
  s.items = items.map((i) => ({ ...i, id: `i${++s.seq}`, attachments: [] }));
  return s;
}

export function demoSomedayStore(): SomedayStore {
  const s = (g.__demoSomeday ??= seed());

  return {
    async listFolders() {
      return s.folders.map((f) => ({
        ...f,
        open: s.items.filter((i) => i.folderId === f.id && !i.done).length,
        done: s.items.filter((i) => i.folderId === f.id && i.done).length,
      }));
    },
    async listItems() {
      return [...s.items]
        .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt.localeCompare(a.createdAt))
        .map((i) => structuredClone(i));
    },
    async addFolder(name, icon) {
      s.folders.push({ id: `f${++s.seq}`, name, icon });
    },
    async deleteFolder(id) {
      s.folders = s.folders.filter((f) => f.id !== id);
      s.items.forEach((i) => {
        if (i.folderId === id) i.folderId = null;
      });
    },
    async addItem(i) {
      const id = `i${++s.seq}`;
      s.items.push({ ...i, id, done: false, createdAt: new Date().toISOString(), attachments: [] });
      return id;
    },
    async updateItem(id, patch) {
      const item = s.items.find((i) => i.id === id);
      if (item) Object.assign(item, Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
    },
    async deleteItem(id) {
      s.items = s.items.filter((i) => i.id !== id);
    },
    async addAttachment() {
      throw new Error("В демо файлы загружаются через addAttachmentData");
    },
    async addAttachmentData(itemId, file) {
      const item = s.items.find((i) => i.id === itemId);
      if (!item) return;
      const buf = Buffer.from(await file.arrayBuffer());
      const att: Attachment = {
        id: `a${++s.seq}`,
        fileName: file.name,
        mimeType: file.type || null,
        size: file.size,
        url: `data:${file.type || "application/octet-stream"};base64,${buf.toString("base64")}`,
      };
      item.attachments.push(att);
    },
    async deleteAttachment(id) {
      s.items.forEach((i) => (i.attachments = i.attachments.filter((a) => a.id !== id)));
    },
  };
}
