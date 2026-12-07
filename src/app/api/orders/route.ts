import { NextResponse } from "next/server";
import { discardUnusedPhoto, findByCode, readPhoto, uploadPhoto } from "@/lib/orders/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorize, fail } from "@/lib/utils/http";
import { normalizeOrderCode, orderCodeError } from "@/lib/utils/order-code";
import type { Profile } from "@/types/database";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function existingResponse(
  existing: { id: string; prepared_by: string; client_request_id: string },
  requestId: string,
  user: Profile,
) {
  // Même tentative déjà aboutie (réponse perdue) : c'est un succès, pas un doublon.
  if (existing.client_request_id === requestId && existing.prepared_by === user.id)
    return NextResponse.json({ ok: true, id: existing.id });
  return fail(409, "Cette commande possède déjà une preuve.", {
    duplicate: true,
    id: user.role === "admin" ? existing.id : undefined,
  });
}

export async function POST(request: Request) {
  const user = await authorize(request);
  if (user instanceof NextResponse) return user;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, "Envoi incomplet. Réessayez.");
  }

  const code = normalizeOrderCode(String(form.get("orderCode") ?? ""));
  const codeProblem = orderCodeError(code);
  if (codeProblem) return fail(400, codeProblem);

  const requestId = String(form.get("requestId") ?? "").toLowerCase();
  if (!UUID.test(requestId)) return fail(400, "Requête invalide.");

  const photo = await readPhoto(form.get("photo"));
  if ("error" in photo) return fail(400, photo.error);

  try {
    const existing = await findByCode(code);
    if (existing) return existingResponse(existing, requestId, user);

    const path = await uploadPhoto(photo.bytes);
    if (!path) return fail(502, "L'envoi de la photo a échoué. Réessayez.");

    const { data, error } = await createAdminClient()
      .from("orders")
      .insert({ order_code: code, photo_path: path, prepared_by: user.id, client_request_id: requestId })
      .select("id")
      .single();

    if (error) {
      // L'insertion a pu aboutir malgré l'erreur : on vérifie avant de supprimer le fichier.
      const now = await findByCode(code);
      if (now) {
        // Si c'est la même tentative, notre fichier peut être celui référencé : on le garde.
        if (now.client_request_id !== requestId) await discardUnusedPhoto(path);
        return existingResponse(now, requestId, user);
      }
      await discardUnusedPhoto(path);
      return fail(500, "L'enregistrement a échoué. Réessayez.");
    }

    return NextResponse.json({ ok: true, id: (data as { id: string }).id });
  } catch (e) {
    console.error("POST /api/orders", e);
    return fail(500, "L'enregistrement n'a pas pu être confirmé. Réessayez.");
  }
}
