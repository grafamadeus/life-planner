"use client";

import { FileText, ImagePlus, Link2, Loader2, Paperclip, Trash2, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { FolderIcon } from "@/components/folder-icon";
import { useCloseModal } from "@/components/modal";
import type { LinkPreview, SomedayFolder, SomedayItem } from "@/lib/data/types";
import {
  createItem,
  deleteAttachment,
  deleteItem,
  previewLink,
  updateItem,
} from "./actions";
import { MAX_FILE_MB, uploadAttachment } from "./upload";

function formatSize(bytes: number | null) {
  if (!bytes) return "";
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} МБ`
    : `${Math.max(1, Math.round(bytes / 1024))} КБ`;
}

/** Создание и редактирование карточки «Когда-нибудь». */
export function ItemEditor({
  item,
  folders,
  defaultFolderId,
  userId,
}: {
  item?: SomedayItem;
  folders: SomedayFolder[];
  defaultFolderId: string | null;
  userId: string;
}) {
  const close = useCloseModal();
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [folderId, setFolderId] = useState<string | null>(item ? item.folderId : defaultFolderId);
  const [links, setLinks] = useState<LinkPreview[]>(item?.links ?? []);
  const [linkInput, setLinkInput] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadingLink, setLoadingLink] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, startSave] = useTransition();
  const [, startOther] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  async function addLink() {
    if (!linkInput.trim()) return;
    setLoadingLink(true);
    setError(null);
    const res = await previewLink(linkInput);
    setLoadingLink(false);
    if ("error" in res) return setError(res.error);
    setLinks((l) => [...l, res]);
    setLinkInput("");
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files];
    const tooBig = list.find((f) => f.size > MAX_FILE_MB * 1024 * 1024);
    if (tooBig) return setError(`Файл «${tooBig.name}» больше ${MAX_FILE_MB} МБ`);
    setError(null);

    if (!item) {
      // Карточки ещё нет: файлы загрузим после сохранения.
      setPendingFiles((p) => [...p, ...list]);
      return;
    }
    setUploading(true);
    try {
      for (const f of list) await uploadAttachment(userId, item.id, f);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось загрузить файл");
    }
    setUploading(false);
  }

  function save() {
    setError(null);
    startSave(async () => {
      if (item) {
        const res = await updateItem(item.id, { title, description, folderId, links });
        if (res.error) return setError(res.error);
        close();
        return;
      }
      const res = await createItem({ title, description, folderId, links });
      if (res.error || !res.id) return setError(res.error ?? "Ошибка");
      try {
        for (const f of pendingFiles) await uploadAttachment(userId, res.id, f);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Файлы не загрузились");
        return;
      }
      close();
    });
  }

  const images = item?.attachments.filter((a) => a.mimeType?.startsWith("image/")) ?? [];
  const files = item?.attachments.filter((a) => !a.mimeType?.startsWith("image/")) ?? [];

  return (
    <div className="space-y-5">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        autoFocus={!item}
        placeholder="Что хочется: посмотреть, купить, сделать…"
        className="field text-lg font-semibold"
      />

      <div>
        <div className="mb-1.5 text-sm font-medium">Папка</div>
        <div className="flex flex-wrap gap-1.5">
          {folders.map((f) => (
            <button
              type="button"
              key={f.id}
              onClick={() => setFolderId(f.id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors ${
                folderId === f.id ? "bg-ink text-paper" : "bg-canvas hover:bg-stone"
              }`}
            >
              <FolderIcon name={f.icon} size={14} /> {f.name}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Описание: зачем, что важно, заметки. Можно длинно."
        rows={6}
        className="field resize-y leading-relaxed"
      />

      {/* Ссылки */}
      <div>
        <div className="mb-1.5 text-sm font-medium">Ссылки</div>
        <div className="space-y-2">
          {links.map((l, i) => (
            <div key={`${l.url}-${i}`} className="group flex gap-3 overflow-hidden rounded-2xl bg-canvas">
              {l.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.image} alt="" referrerPolicy="no-referrer" className="h-20 w-28 shrink-0 object-cover" />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center bg-stone/60 text-muted">
                  <Link2 size={20} />
                </div>
              )}
              <a href={l.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 py-2.5">
                <div className="truncate text-sm font-semibold">{l.title ?? l.url}</div>
                {l.description && <div className="line-clamp-2 text-xs text-muted">{l.description}</div>}
                <div className="mt-0.5 truncate text-[11px] text-muted">{l.site}</div>
              </a>
              <button
                onClick={() => setLinks((ls) => ls.filter((_, j) => j !== i))}
                className="px-3 text-muted transition hover:text-down"
                aria-label="Убрать ссылку"
              >
                <X size={15} />
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLink();
                }
              }}
              placeholder="Вставьте ссылку: youtube.com/…, магазин, статья"
              className="field"
            />
            <button
              type="button"
              onClick={addLink}
              disabled={loadingLink}
              className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-canvas px-4 text-sm font-medium transition hover:bg-stone disabled:opacity-60"
            >
              {loadingLink ? <Loader2 size={15} className="animate-spin" /> : <Link2 size={15} />}
              Добавить
            </button>
          </div>
        </div>
      </div>

      {/* Файлы и скриншоты */}
      <div>
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="font-medium">Файлы и скриншоты</span>
          <span className="text-xs text-muted">до {MAX_FILE_MB} МБ</span>
        </div>
        {images.length > 0 && (
          <div className="mb-2 grid grid-cols-3 gap-2">
            {images.map((a) => (
              <div key={a.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-canvas">
                <a href={a.url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.fileName} className="h-full w-full object-cover" />
                </a>
                <button
                  onClick={() => startOther(() => deleteAttachment(a.id))}
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink/70 text-paper opacity-0 transition group-hover:opacity-100 max-sm:opacity-100"
                  aria-label="Удалить файл"
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
        {[...files, ...pendingFiles.map((f, i) => ({ id: `p${i}`, fileName: f.name, size: f.size, url: "", mimeType: f.type }))].map((a) => (
          <div key={a.id} className="mb-1.5 flex items-center gap-3 rounded-2xl bg-canvas px-3 py-2.5 text-sm">
            <FileText size={16} className="shrink-0 text-muted" />
            {a.url ? (
              <a href={a.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate hover:underline">
                {a.fileName}
              </a>
            ) : (
              <span className="min-w-0 flex-1 truncate">
                {a.fileName} <span className="text-muted">· загрузится при сохранении</span>
              </span>
            )}
            <span className="shrink-0 text-xs text-muted">{formatSize(a.size)}</span>
            <button
              onClick={() =>
                a.url
                  ? startOther(() => deleteAttachment(a.id))
                  : setPendingFiles((p) => p.filter((_, i) => `p${i}` !== a.id))
              }
              className="text-muted transition hover:text-down"
              aria-label="Удалить файл"
            >
              <X size={14} />
            </button>
          </div>
        ))}
        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 py-4 text-sm text-muted transition hover:border-ink hover:text-ink disabled:opacity-60"
        >
          {uploading ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Загружаю…
            </>
          ) : (
            <>
              <ImagePlus size={16} /> Прикрепить скриншот или файл <Paperclip size={14} />
            </>
          )}
        </button>
      </div>

      {error && <p className="text-sm text-down">{error}</p>}

      <div className="flex gap-2">
        {item && (
          <button
            type="button"
            onClick={() =>
              startOther(async () => {
                await deleteItem(item.id);
                close();
              })
            }
            className="flex items-center justify-center rounded-full bg-down/10 px-5 text-down transition hover:bg-down/20"
            aria-label="Удалить карточку"
          >
            <Trash2 size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="flex-1 rounded-full bg-ink py-3.5 text-sm font-semibold text-paper transition hover:bg-ink/85 disabled:opacity-60"
        >
          {saving ? "Сохраняю…" : item ? "Сохранить" : "Добавить карточку"}
        </button>
      </div>
    </div>
  );
}
