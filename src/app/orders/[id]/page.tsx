import { notFound } from "next/navigation";
import { ReplaceProofForm } from "@/components/orders/ReplaceProofForm";
import { Header } from "@/components/ui/Header";
import { requireProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils/dates";
import type { AuditLog, OrderWithPreparer } from "@/types/database";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireProfile();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("orders").select("*, profiles(full_name)").eq("id", id).maybeSingle();
  const order = data as unknown as OrderWithPreparer | null;
  if (!order) notFound();

  const isAdmin = profile.role === "admin";
  let revisions: AuditLog[] = [];
  if (isAdmin) {
    const { data: logs } = await supabase
      .from("audit_logs")
      .select("*, profiles(full_name)")
      .eq("order_id", id)
      .eq("action", "preuve_corrigee")
      .order("created_at", { ascending: false });
    revisions = (logs ?? []) as unknown as AuditLog[];
  }
  // Le paramètre v évite d'afficher l'ancienne image après une correction.
  const photoUrl = `/api/orders/${order.id}/photo?v=${encodeURIComponent(order.photo_path)}`;

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto flex max-w-2xl flex-col gap-4 p-4">
        <dl className="card grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="text-slate-500">Code</dt><dd className="break-all font-mono font-bold">{order.order_code}</dd>
          <dt className="text-slate-500">Préparateur</dt><dd>{order.profiles?.full_name}</dd>
          <dt className="text-slate-500">Date</dt><dd>{formatDate(order.created_at)}</dd>
          <dt className="text-slate-500">Heure</dt><dd>{formatTime(order.created_at)}</dd>
          <dt className="text-slate-500">Statut</dt><dd>{order.status === "corrigee" ? "Corrigée" : "Enregistrée"}</dd>
          <dt className="text-slate-500">Identifiant</dt><dd className="break-all text-xs">{order.id}</dd>
        </dl>
        <img src={photoUrl} alt={`Preuve de la commande ${order.order_code}`} className="w-full rounded-2xl bg-slate-200" />
        <a href={`/api/orders/${order.id}/photo?download=1`} className="btn btn-primary">Télécharger la photo</a>

        {isAdmin && revisions.length > 0 && (
          <section className="card">
            <h2 className="mb-2 font-semibold">Historique des corrections</h2>
            <ul className="flex flex-col gap-3 text-sm">
              {revisions.map((r) => (
                <li key={r.id}>
                  {formatDate(r.created_at)} {formatTime(r.created_at)} · {r.profiles?.full_name} : {String(r.details.reason)}
                  <br />Ancien code : <span className="font-mono">{String(r.details.old_code)}</span>
                  {" · "}
                  <a className="underline" target="_blank" href={`/api/orders/${order.id}/photo?revision=${r.id}`}>Ancienne photo</a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {isAdmin && <ReplaceProofForm orderId={order.id} />}
      </main>
    </>
  );
}
