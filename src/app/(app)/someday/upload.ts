"use client";

import { isDemo } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import { registerAttachment, uploadDemoAttachment } from "./actions";

export const MAX_FILE_MB = isDemo ? 1 : 20;

function safeName(name: string) {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot).replace(/[^\w.]/g, "") : "";
  const base = (dot > 0 ? name.slice(0, dot) : name).replace(/[^\w-]+/g, "_").slice(0, 60);
  return `${base || "file"}${ext}`;
}

/** Загружает файл карточки: в Storage напрямую из браузера, в демо через сервер. */
export async function uploadAttachment(userId: string, itemId: string, file: File) {
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(`Файл «${file.name}» больше ${MAX_FILE_MB} МБ`);
  }

  if (isDemo) {
    const fd = new FormData();
    fd.append("file", file);
    await uploadDemoAttachment(itemId, fd);
    return;
  }

  const path = `${userId}/${itemId}/${Date.now()}-${safeName(file.name)}`;
  const { error } = await createClient()
    .storage.from("someday")
    .upload(path, file, { contentType: file.type || undefined });
  if (error) throw new Error(`Не удалось загрузить «${file.name}»`);

  await registerAttachment(itemId, {
    storagePath: path,
    fileName: file.name,
    mimeType: file.type || null,
    size: file.size,
  });
}
