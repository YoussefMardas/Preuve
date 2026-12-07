import { redirect } from "next/navigation";
import { CaptureFlow } from "@/components/camera/CaptureFlow";
import { requireProfile } from "@/lib/auth/session";
import { normalizeOrderCode, orderCodeError } from "@/lib/utils/order-code";

export default async function CapturePage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const profile = await requireProfile();
  const code = normalizeOrderCode((await searchParams).code ?? "");
  if (orderCodeError(code)) redirect("/scanner");
  return <CaptureFlow key={code} code={code} isAdmin={profile.role === "admin"} />;
}
