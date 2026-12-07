import Link from "next/link";
import { Header } from "@/components/ui/Header";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils/dates";
import type { AuditLog } from "@/types/database";

const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const profile = await requireAdmin();
  const page = Math.max(1, Math.floor(Number((await searchParams).page)) || 1);
  const supabase = await createClient();
  const { data, count } = await supabase
    .from("audit_logs")
    .select("*, profiles(full_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const logs = (data ?? []) as unknown as AuditLog[];

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto flex max-w-3xl flex-col gap-2 p-4">
        <h1 className="font-semibold">Journal des actions administratives</h1>
        {logs.map((log) => (
          <div key={log.id} className="card text-sm">
            <p>
              <strong>{log.action.replaceAll("_", " ")}</strong> · {log.profiles?.full_name} · {formatDate(log.created_at)} {formatTime(log.created_at)}
            </p>
            {log.order_id && <Link className="underline" href={`/orders/${log.order_id}`}>Voir la commande</Link>}
            <pre className="overflow-x-auto text-xs text-slate-500">{JSON.stringify(log.details)}</pre>
          </div>
        ))}
        {!logs.length && <p className="card text-slate-500">Aucune action.</p>}
        <div className="flex justify-between">
          {page > 1 ? <Link className="btn btn-secondary" href={`?page=${page - 1}`}>Précédent</Link> : <span />}
          {page * PAGE_SIZE < (count ?? 0) && <Link className="btn btn-secondary" href={`?page=${page + 1}`}>Suivant</Link>}
        </div>
      </main>
    </>
  );
}
