import "server-only";
import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth/session";
import type { Profile } from "@/types/database";

export const fail = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ ok: false, error, ...extra }, { status });

/** Contrôle d'origine, de session et de rôle pour les routes API. */
export async function authorize(request: Request, adminOnly = false): Promise<Profile | NextResponse> {
  if (request.method !== "GET") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (origin && new URL(origin).host !== host) return fail(403, "Origine refusée.");
  }
  const profile = await getProfile();
  if (!profile) return fail(401, "Session expirée ou compte désactivé. Reconnectez-vous.");
  if (adminOnly && profile.role !== "admin") return fail(403, "Réservé à l'administrateur.");
  return profile;
}
