"use server";

import { revalidatePath } from "next/cache";
import { somedayStore } from "@/lib/data/store";
import type { LinkPreview } from "@/lib/data/types";
import { getCurrentUser } from "@/lib/auth";
import { fetchLinkPreview, normalizeUrl } from "@/lib/link-preview";

const refresh = () => revalidatePath("/", "layout");

export async function previewLink(raw: string): Promise<LinkPreview | { error: string }> {
  const url = normalizeUrl(raw);
  if (!url) return { error: "Это не похоже на ссылку" };
  return fetchLinkPreview(url);
}

export async function createItem(input: {
  folderId: string | null;
  title: string;
  description: string | null;
  links: LinkPreview[];
}): Promise<{ id?: string; error?: string }> {
  const title = input.title.trim();
  if (!title) return { error: "Напишите название" };
  try {
    const id = await somedayStore().addItem({
      folderId: input.folderId,
      title,
      description: input.description?.trim() || null,
      links: input.links.slice(0, 20),
    });
    refresh();
    return { id };
  } catch (e) {
    console.error(e);
    return { error: "Не удалось сохранить. Попробуйте ещё раз." };
  }
}

export async function updateItem(
  id: string,
  patch: {
    folderId?: string | null;
    title?: string;
    description?: string | null;
    links?: LinkPreview[];
    done?: boolean;
  },
): Promise<{ error?: string }> {
  if (patch.title !== undefined && !patch.title.trim()) return { error: "Напишите название" };
  try {
    const clean: typeof patch = {};
    if (patch.folderId !== undefined) clean.folderId = patch.folderId;
    if (patch.title !== undefined) clean.title = patch.title.trim();
    if (patch.description !== undefined) clean.description = patch.description?.trim() || null;
    if (patch.links !== undefined) clean.links = patch.links.slice(0, 20);
    if (patch.done !== undefined) clean.done = patch.done;
    await somedayStore().updateItem(id, clean);
    refresh();
    return {};
  } catch (e) {
    console.error(e);
    return { error: "Не удалось сохранить. Попробуйте ещё раз." };
  }
}

export async function deleteItem(id: string) {
  await somedayStore().deleteItem(id);
  refresh();
}

export async function addFolder(name: string, icon: string | null): Promise<{ error?: string }> {
  const n = name.trim();
  if (!n) return { error: "Напишите название папки" };
  try {
    await somedayStore().addFolder(n.slice(0, 40), icon);
    refresh();
    return {};
  } catch (e) {
    console.error(e);
    return { error: "Не удалось создать папку" };
  }
}

export async function deleteFolder(id: string) {
  await somedayStore().deleteFolder(id);
  refresh();
}

/** Боевой режим: файл уже лежит в Storage по пути user_id/item_id/имя. */
export async function registerAttachment(
  itemId: string,
  a: { storagePath: string; fileName: string; mimeType: string | null; size: number | null },
) {
  const user = await getCurrentUser();
  if (!user || !a.storagePath.startsWith(`${user.id}/${itemId}/`)) {
    throw new Error("Неверный путь файла");
  }
  await somedayStore().addAttachment(itemId, a);
  refresh();
}

/** Демо: файл приходит через сервер (до 1 МБ). */
export async function uploadDemoAttachment(itemId: string, fd: FormData) {
  const file = fd.get("file");
  const store = somedayStore();
  if (!(file instanceof File) || !store.addAttachmentData) return;
  await store.addAttachmentData(itemId, file);
  refresh();
}

export async function deleteAttachment(id: string) {
  await somedayStore().deleteAttachment(id);
  refresh();
}
