import { ScanFlow } from "@/components/scanner/ScanFlow";
import { requireProfile } from "@/lib/auth/session";

export default async function ScannerPage() {
  await requireProfile();
  return <ScanFlow />;
}
