import { createClient } from "@/lib/supabase/server";
import type { LinkPreview, SomedayItem, SomedayStore } from "./types";

export const SOMEDAY_BUCKET = "someday";

function check<T extends { error: { message: string } | null }>(res: T): T {
  if (res.error) throw new Error(res.error.message);
  return res;
}

type ItemRow = {
  id: string;
  folder_id: string | null;
  title: string;
  description: string | null;
  links: LinkPreview[] | null;
  done: boolean;
  created_at: string;
  someday_attachments: {
    id: string;
    storage_path: string;
    file_name: string;
    mime_type: string | null;
    size_bytes: number | null;
  }[];
};

export function supabaseSomedayStore(): SomedayStore {
  const db = createClient();

  return {
    async listFolders() {
      const supabase = await db;
      const [folders, items] = await Promise.all([
        supabase.from("someday_folders").select("id, name, icon").order("position").order("created_at"),
        supabase.from("someday_items").select("folder_id, done"),
      ]);
      check(folders);
      check(items);
      return (folders.data ?? []).map((f) => {
        const own = (items.data ?? []).filter((i) => i.folder_id === f.id);
        return {
          id: f.id,
          name: f.name,
          icon: f.icon,
          open: own.filter((i) => !i.done).length,
          done: own.filter((i) => i.done).length,
        };
      });
    },

    async listItems() {
      const supabase = await db;
      const { data } = check(
        await supabase
          .from("someday_items")
          .select(
            "id, folder_id, title, description, links, done, created_at, someday_attachments(id, storage_path, file_name, mime_type, size_bytes)",
          )
          .order("done")
          .order("created_at", { ascending: false }),
      );
      const rows = (data ?? []) as ItemRow[];

      // Временные ссылки на файлы из закрытого бакета, одним запросом.
      const paths = rows.flatMap((r) => r.someday_attachments.map((a) => a.storage_path));
      const signed = new Map<string, string>();
      if (paths.length) {
        const { data: urls } = await supabase.storage
          .from(SOMEDAY_BUCKET)
          .createSignedUrls(paths, 60 * 60);
        for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
      }

      return rows.map(
        (r): SomedayItem => ({
          id: r.id,
          folderId: r.folder_id,
          title: r.title,
          description: r.description,
          links: r.links ?? [],
          done: r.done,
          createdAt: r.created_at,
          attachments: r.someday_attachments.map((a) => ({
            id: a.id,
            fileName: a.file_name,
            mimeType: a.mime_type,
            size: a.size_bytes,
            url: signed.get(a.storage_path) ?? "",
          })),
        }),
      );
    },

    async addFolder(name, icon) {
      const supabase = await db;
      const { count } = await supabase
        .from("someday_folders")
        .select("id", { count: "exact", head: true });
      check(
        await supabase
          .from("someday_folders")
          .insert({ name, icon, position: (count ?? 0) + 1 }),
      );
    },

    async deleteFolder(id) {
      // Карточки не удаляются: остаются во «Всём» без папки.
      check(await (await db).from("someday_folders").delete().eq("id", id));
    },

    async addItem(i) {
      const { data } = check(
        await (await db)
          .from("someday_items")
          .insert({
            folder_id: i.folderId,
            title: i.title,
            description: i.description,
            links: i.links,
          })
          .select("id")
          .single(),
      );
      return data!.id;
    },

    async updateItem(id, p) {
      const row: Record<string, unknown> = {};
      if (p.folderId !== undefined) row.folder_id = p.folderId;
      if (p.title !== undefined) row.title = p.title;
      if (p.description !== undefined) row.description = p.description;
      if (p.links !== undefined) row.links = p.links;
      if (p.done !== undefined) {
        row.done = p.done;
        row.done_at = p.done ? new Date().toISOString() : null;
      }
      check(await (await db).from("someday_items").update(row).eq("id", id));
    },

    async deleteItem(id) {
      const supabase = await db;
      const { data } = await supabase
        .from("someday_attachments")
        .select("storage_path")
        .eq("item_id", id);
      const paths = (data ?? []).map((a) => a.storage_path);
      if (paths.length) await supabase.storage.from(SOMEDAY_BUCKET).remove(paths);
      check(await supabase.from("someday_items").delete().eq("id", id));
    },

    async addAttachment(itemId, a) {
      check(
        await (await db).from("someday_attachments").insert({
          item_id: itemId,
          storage_path: a.storagePath,
          file_name: a.fileName,
          mime_type: a.mimeType,
          size_bytes: a.size,
        }),
      );
    },

    async deleteAttachment(id) {
      const supabase = await db;
      const { data } = await supabase
        .from("someday_attachments")
        .select("storage_path")
        .eq("id", id)
        .single();
      if (data) await supabase.storage.from(SOMEDAY_BUCKET).remove([data.storage_path]);
      check(await supabase.from("someday_attachments").delete().eq("id", id));
    },
  };
}
