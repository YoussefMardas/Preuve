import { NextResponse } from "next/server";
import { discardUnusedPhoto, readPhoto, uploadPhoto } from "@/lib/orders/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorize, fail } from "@/lib/utils/http";
import { normalizeOrderCode, orderCodeError } from "@/lib/utils/order-code";

/** Correction exceptionnelle : l'ancienne photo est conservée et l'action journalisée. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await authorize(request, true);
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const form = await request.formData();

  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 5) return fail(400, "Indiquez le motif de la correction (5 caractères minimum).");

  const rawCode = normalizeOrderCode(String(form.get("orderCode") ?? ""));
  if (rawCode) {
    const problem = orderCodeError(rawCode);
    if (problem) return fail(400, problem);
  }

  let path: string | null = null;
  const file = form.get("photo");
  if (file instanceof File && file.size > 0) {
    const photo = await readPhoto(file);
    if ("error" in photo) return fail(400, photo.error);
    path = await uploadPhoto(photo.bytes);
    if (!path) return fail(502, "L'envoi de la photo a échoué.");
  }
  if (!path && !rawCode) return fail(400, "Rien à corriger.");

  const { error } = await createAdminClient().rpc("replace_order_proof", {
    p_order_id: id,
    p_actor: user.id,
    p_new_code: rawCode || null,
    p_new_photo_path: path,
    p_reason: reason,
  });

  if (error) {
    // Code d'erreur PostgreSQL présent : la transaction a été annulée, le fichier est inutilisé.
    if (path && error.code) await discardUnusedPhoto(path);
    return error.code === "23505"
      ? fail(409, "Ce code est déjà utilisé par une autre commande.")
      : fail(500, "La correction a échoué.");
  }
  return NextResponse.json({ ok: true });
}
