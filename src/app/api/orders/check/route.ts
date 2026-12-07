import { NextResponse } from "next/server";
import { findByCode } from "@/lib/orders/service";
import { authorize, fail } from "@/lib/utils/http";
import { normalizeOrderCode, orderCodeError } from "@/lib/utils/order-code";

export async function GET(request: Request) {
  const user = await authorize(request);
  if (user instanceof NextResponse) return user;

  const code = normalizeOrderCode(new URL(request.url).searchParams.get("code") ?? "");
  const problem = orderCodeError(code);
  if (problem) return fail(400, problem);

  try {
    const existing = await findByCode(code);
    return NextResponse.json({
      ok: true,
      exists: Boolean(existing),
      id: existing && user.role === "admin" ? existing.id : undefined,
    });
  } catch {
    return fail(500, "Vérification impossible. Réessayez.");
  }
}
