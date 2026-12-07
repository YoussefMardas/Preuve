import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorize, fail } from "@/lib/utils/http";

const ROLES = ["admin", "preparateur"];
const MIN_PASSWORD = 10;

export async function POST(request: Request) {
  const actor = await authorize(request, true);
  if (actor instanceof NextResponse) return actor;
  const body = await request.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const fullName = String(body.fullName ?? "").trim();
  const role = String(body.role ?? "preparateur");

  if (!email.includes("@") || !fullName || !ROLES.includes(role)) return fail(400, "Champs incomplets.");
  if (password.length < MIN_PASSWORD) return fail(400, `Mot de passe : ${MIN_PASSWORD} caractères minimum.`);

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) return fail(400, "Création impossible (email déjà utilisé ?).");

  const { error: profileError } = await admin
    .from("profiles")
    .update({ full_name: fullName, role, is_active: true })
    .eq("id", data.user.id);
  if (profileError) return fail(500, "Compte créé mais non activé : activez-le dans la liste.");

  await admin.from("audit_logs").insert({
    user_id: actor.id,
    action: "utilisateur_cree",
    details: { target_id: data.user.id, email, role },
  });
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  const actor = await authorize(request, true);
  if (actor instanceof NextResponse) return actor;
  const body = await request.json().catch(() => ({}));
  const id = String(body.id ?? "");
  const admin = createAdminClient();

  const changes: { is_active?: boolean; role?: string } = {};
  if (typeof body.isActive === "boolean") changes.is_active = body.isActive;
  if (ROLES.includes(body.role)) changes.role = body.role;
  const password = typeof body.password === "string" ? body.password : "";

  if (!id || (!Object.keys(changes).length && !password)) return fail(400, "Rien à modifier.");
  if (id === actor.id && Object.keys(changes).length)
    return fail(400, "Vous ne pouvez pas modifier votre propre accès.");
  if (password && password.length < MIN_PASSWORD)
    return fail(400, `Mot de passe : ${MIN_PASSWORD} caractères minimum.`);

  if (password || changes.is_active !== undefined) {
    const { error } = await admin.auth.admin.updateUserById(id, {
      ...(password ? { password } : {}),
      ...(changes.is_active === undefined ? {} : { ban_duration: changes.is_active ? "none" : "876000h" }),
    });
    if (error) return fail(500, "Modification impossible.");
  }
  if (Object.keys(changes).length) {
    const { error } = await admin.from("profiles").update(changes).eq("id", id);
    if (error) return fail(500, "Modification impossible.");
  }

  await admin.from("audit_logs").insert({
    user_id: actor.id,
    action: password ? "mot_de_passe_reinitialise" : "utilisateur_modifie",
    details: { target_id: id, ...changes },
  });
  return NextResponse.json({ ok: true });
}
