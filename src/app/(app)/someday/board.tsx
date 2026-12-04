"use client";

import { Check, Link2, Paperclip, Plus, Sparkles, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { Card } from "@/components/card";
import { FOLDER_ICONS, FolderIcon } from "@/components/folder-icon";
import { Modal } from "@/components/modal";
import { Segmented } from "@/components/segmented";
import type { SomedayFolder, SomedayItem } from "@/lib/data/types";
import { addFolder, deleteFolder, updateItem } from "./actions";
import { ItemEditor } from "./item-editor";

type Show = "open" | "done" | "all";

export function SomedayBoard({
  folders,
  items,
  userId,
}: {
  folders: SomedayFolder[];
  items: SomedayItem[];
  userId: string;
}) {
  const [folderId, setFolderId] = useState<string | "all">("all");
  const [show, setShow] = useState<Show>("open");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [, start] = useTransition();
  const [list, setDone] = useOptimistic(items, (l, p: { id: string; done: boolean }) =>
    l.map((i) => (i.id === p.id ? { ...i, done: p.done } : i)),
  );

  const inFolder = list.filter((i) => folderId === "all" || i.folderId === folderId);
  const visible = inFolder.filter((i) => (show === "all" ? true : show === "done" ? i.done : !i.done));
  const visibleIds = new Set(visible.map((i) => i.id));
  const current = folders.find((f) => f.id === folderId);
  const editingItem = editing && editing !== "new" ? list.find((i) => i.id === editing) : undefined;

  function toggle(i: SomedayItem) {
    start(async () => {
      setDone({ id: i.id, done: !i.done });
      await updateItem(i.id, { done: !i.done });
    });
  }

  const totalOpen = list.filter((i) => !i.done).length;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Папки */}
        <Card index={1} className="h-fit lg:sticky lg:top-6">
          <div className="-mx-1 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            <FolderButton
              active={folderId === "all"}
              onClick={() => setFolderId("all")}
              icon={<Sparkles size={16} />}
              name="Всё"
              count={totalOpen}
            />
            {folders.map((f) => (
              <FolderButton
                key={f.id}
                active={folderId === f.id}
                onClick={() => setFolderId(f.id)}
                icon={<FolderIcon name={f.icon} />}
                name={f.name}
                count={list.filter((i) => i.folderId === f.id && !i.done).length}
              />
            ))}
          </div>
          <NewFolder />
        </Card>

        {/* Карточки */}
        <div className="min-w-0">
          <div className="rise mb-4 flex flex-wrap items-center justify-between gap-3" style={{ "--i": 2 } as React.CSSProperties}>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">{current?.name ?? "Всё"}</h2>
              {current && current.open + current.done === 0 && (
                <FolderDelete id={current.id} onDeleted={() => setFolderId("all")} />
              )}
            </div>
            <div className="flex items-center gap-2">
              <Segmented
                size="sm"
                value={show}
                onChange={setShow}
                options={[
                  { value: "open", label: "Впереди" },
                  { value: "done", label: "Сделано" },
                  { value: "all", label: "Все" },
                ]}
              />
              <button
                onClick={() => setEditing("new")}
                className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-ink/85"
              >
                <Plus size={16} /> Карточка
              </button>
            </div>
          </div>

          {visible.length === 0 && (
            <Card index={3} className="py-16 text-center">
              <p className="text-muted">
                {show === "done" ? "Здесь появится то, что уже сделано." : "Пока пусто. Добавьте первую карточку."}
              </p>
            </Card>
          )}
          {/* Все карточки остаются на странице, а лишние просто прячутся: смена папки
              мгновенная, картинки не грузятся заново. */}
          <div className={`columns-1 gap-4 sm:columns-2 2xl:columns-3 ${visible.length === 0 ? "hidden" : ""}`}>
            {list.map((i, k) => (
              <ItemCard
                key={i.id}
                item={i}
                hidden={!visibleIds.has(i.id)}
                index={3 + Math.min(k, 8)}
                folder={folders.find((f) => f.id === i.folderId)}
                showFolder={folderId === "all"}
                onOpen={() => setEditing(i.id)}
                onToggle={() => toggle(i)}
              />
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={editing === "new" || !!editingItem}
        onClose={() => setEditing(null)}
        title={editingItem ? "Карточка" : "Новая карточка"}
        wide
      >
        <ItemEditor
          key={editing ?? "none"}
          item={editingItem}
          folders={folders}
          defaultFolderId={folderId === "all" ? (folders[0]?.id ?? null) : folderId}
          userId={userId}
        />
      </Modal>
    </>
  );
}

function FolderButton({
  active,
  onClick,
  icon,
  name,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  name: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
        active ? "bg-ink text-paper" : "hover:bg-canvas"
      }`}
    >
      {icon}
      <span className="flex-1 text-left">{name}</span>
      <span className={`text-xs ${active ? "text-paper/60" : "text-muted"}`}>{count}</span>
    </button>
  );
}

function NewFolder() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("star");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-ink/20 py-2.5 text-sm text-muted transition hover:border-ink hover:text-ink"
      >
        <Plus size={14} /> Папка
      </button>
    );
  }

  return (
    <div className="mt-2 space-y-2 rounded-2xl bg-canvas p-3">
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
        placeholder="Название папки"
        className="w-full rounded-xl bg-paper px-3 py-2 text-sm outline-none ring-ink focus:ring-2"
      />
      <div className="flex flex-wrap gap-1">
        {Object.entries(FOLDER_ICONS).map(([key, Icon]) => (
          <button
            key={key}
            onClick={() => setIcon(key)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
              icon === key ? "bg-ink text-paper" : "hover:bg-stone"
            }`}
            aria-label={key}
          >
            <Icon size={15} />
          </button>
        ))}
      </div>
      {error && <p className="text-xs text-down">{error}</p>}
      <div className="flex gap-2">
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await addFolder(name, icon);
              if (res.error) return setError(res.error);
              setName("");
              setOpen(false);
            })
          }
          className="flex-1 rounded-full bg-ink py-2 text-sm font-medium text-paper disabled:opacity-60"
        >
          Создать
        </button>
        <button onClick={() => setOpen(false)} className="px-3 text-sm text-muted">
          Отмена
        </button>
      </div>
    </div>
  );
}

function FolderDelete({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [, start] = useTransition();
  return (
    <button
      onClick={() =>
        start(async () => {
          await deleteFolder(id);
          onDeleted();
        })
      }
      title="Удалить пустую папку"
      className="rounded-full p-2 text-muted transition hover:bg-paper hover:text-down"
    >
      <Trash2 size={15} />
    </button>
  );
}

function ItemCard({
  item,
  hidden,
  folder,
  showFolder,
  index,
  onOpen,
  onToggle,
}: {
  item: SomedayItem;
  hidden: boolean;
  folder?: SomedayFolder;
  showFolder: boolean;
  index: number;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const image =
    item.attachments.find((a) => a.mimeType?.startsWith("image/") && a.url)?.url ??
    item.links.find((l) => l.image)?.image ??
    null;
  const fileCount = item.attachments.length;

  return (
    <div
      className={`rise mb-4 break-inside-avoid transition-all duration-500 ${
        item.done ? "opacity-45 grayscale" : ""
      } ${hidden ? "hidden" : ""}`}
      style={{ "--i": index } as React.CSSProperties}
    >
      <article className="group overflow-hidden rounded-[24px] bg-paper transition-shadow hover:shadow-[0_8px_30px_rgb(0_0_0/0.06)]">
        {image && (
          <button onClick={onOpen} className="block w-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt=""
              referrerPolicy="no-referrer"
              className="max-h-56 w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </button>
        )}
        <div className="p-4">
          <div className="flex items-start gap-3">
            <button onClick={onOpen} className="min-w-0 flex-1 text-left">
              {showFolder && folder && (
                <div className="mb-1 flex items-center gap-1.5 text-xs text-muted">
                  <FolderIcon name={folder.icon} size={12} /> {folder.name}
                </div>
              )}
              <h3 className={`font-semibold leading-snug ${item.done ? "line-through" : ""}`}>{item.title}</h3>
            </button>
            <button
              onClick={onToggle}
              aria-label={item.done ? "Вернуть в список" : "Отметить сделанным"}
              title={item.done ? "Вернуть в список" : "Сделано"}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                item.done ? "border-ink bg-ink text-paper" : "border-ink/25 hover:border-ink"
              }`}
            >
              {item.done && <Check size={14} strokeWidth={3} />}
            </button>
          </div>

          {item.description && (
            <button onClick={onOpen} className="mt-1.5 block text-left">
              <p className="line-clamp-4 whitespace-pre-line text-sm text-muted">{item.description}</p>
            </button>
          )}

          {(item.links.length > 0 || fileCount > 0) && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.links.slice(0, 3).map((l, k) => (
                <a
                  key={`${l.url}-${k}`}
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex max-w-full items-center gap-1 truncate rounded-full bg-canvas px-2.5 py-1 text-xs transition hover:bg-stone"
                >
                  <Link2 size={11} className="shrink-0" /> <span className="truncate">{l.site ?? l.url}</span>
                </a>
              ))}
              {fileCount > 0 && (
                <span className="flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 text-xs">
                  <Paperclip size={11} /> {fileCount}
                </span>
              )}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
