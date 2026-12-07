import "server-only";
import { randomUUID } from "node:crypto";
import { BUCKET, createAdminClient } from "@/lib/supabase/admin";
import { monthFolder } from "@/lib/utils/dates";
import { isJpeg, MAX_PHOTO_BYTES } from "@/lib/utils/photo";

export async function readPhoto(file: unknown): Promise<{ bytes: Uint8Array } | { error: string }> {
  if (!(file instanceof File) || file.size === 0) return { error: "Une photo est obligatoire." };
  if (file.size > MAX_PHOTO_BYTES) return { error: "Photo trop volumineuse (4 Mo maximum)." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isJpeg(bytes)) return { error: "Format de photo non accepté (JPEG attendu)." };
  return { bytes };
}

export async function uploadPhoto(bytes: Uint8Array): Promise<string | null> {
  const path = `${monthFolder()}/${randomUUID()}.jpg`;
  // upsert: false → une photo existante n'est jamais écrasée.
  const { error } = await createAdminClient()
    .storage.from(BUCKET)
    .upload(path, bytes, { contentType: "image/jpeg", upsert: false });
  return error ? null : path;
}

export async function discardUnusedPhoto(path: string) {
  await createAdminClient().storage.from(BUCKET).remove([path]);
}

export async function findByCode(code: string) {
  const { data, error } = await createAdminClient()
    .from("orders")
    .select("id, prepared_by, client_request_id")
    .eq("order_code", code)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as { id: string; prepared_by: string; client_request_id: string } | null;
}
