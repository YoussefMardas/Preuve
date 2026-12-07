import { ScanFlow } from "@/components/scanner/ScanFlow";
import { requireProfile } from "@/lib/auth/session";

export default async function ScannerPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  await requireProfile();
  const { mode } = await searchParams;
  return <ScanFlow startManual={mode === "manuel"} />;
}
