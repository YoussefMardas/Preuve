import { UserManager } from "@/components/dashboard/UserManager";
import { Header } from "@/components/ui/Header";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export default async function UsersPage() {
  const profile = await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("*").order("full_name");
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto max-w-2xl p-4">
        <UserManager users={(data ?? []) as Profile[]} currentId={profile.id} />
      </main>
    </>
  );
}
