import { NextResponse } from "next/server";
import { BUCKET, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { authorize, fail } from "@/lib/utils/http";
import type { Order } from "@/types/database";

/** Redirige vers une URL signée temporaire (60 s). ?download=1 pour télécharger. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await authorize(request);
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const url = new URL(request.url);

  // Lecture avec la session de l'utilisateur : RLS décide s'il a accès.
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
  const order = data as Order | null;
  if (!order) return fail(404, "Preuve introuvable.");

  let path = order.photo_path;
  const revision = url.searchParams.get("revision");
  if (revision) {
    // Anciennes photos : visibles uniquement par l'admin (RLS sur audit_logs).
    const { data: log } = await supabase
      .from("audit_logs")
      .select("details")
      .eq("id", revision)
      .eq("order_id", id)
      .maybeSingle();
    const old = (log as { details: { old_photo_path?: string } } | null)?.details.old_photo_path;
    if (!old) return fail(404, "Ancienne photo introuvable.");
    path = old;
  }

  const download = url.searchParams.get("download") === "1";
  const filename = `preuve-${order.order_code.replace(/[^A-Z0-9_-]/g, "_")}.jpg`;
  const admin = createAdminClient();
  const { data: signed, error } = await admin.storage
    .from(BUCKET)
    .createSignedUrl(path, 60, download ? { download: filename } : undefined);
  if (error || !signed) return fail(502, "Photo momentanément indisponible.");

  if (download && user.role === "admin") {
    await admin.from("audit_logs").insert({ user_id: user.id, action: "photo_telechargee", order_id: id });
  }

  const response = NextResponse.redirect(signed.signedUrl);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
