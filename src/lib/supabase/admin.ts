import "server-only";
import { createClient } from "@supabase/supabase-js";

export const BUCKET = "order-proofs";

/** Client service_role : contourne RLS. À n'utiliser qu'après contrôle des droits. */
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
