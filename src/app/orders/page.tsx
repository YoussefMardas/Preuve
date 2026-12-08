import Link from "next/link";
import { OrderList } from "@/components/orders/OrderList";
import { Header } from "@/components/ui/Header";
import { requireProfile } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/queries";
import { createClient } from "@/lib/supabase/server";

type Params = { q?: string; from?: string; to?: string; preparer?: string; page?: string };
const PAGE_SIZE = 25;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Params> }) {
  const profile = await requireProfile();
  const params = await searchParams;
  const isAdmin = profile.role === "admin";
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const { orders, total, error } = await listOrders({
    ...params,
    preparer: isAdmin ? params.preparer : profile.id,
    page,
    pageSize: PAGE_SIZE,
  });

  let preparers: { id: string; full_name: string }[] = [];
  if (isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("profiles").select("id, full_name").order("full_name");
    preparers = data ?? [];
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (target: number) => {
    const query = new URLSearchParams(
      Object.entries({ ...params, page: String(target) }).filter(([, v]) => v) as [string, string][],
    );
    return `/orders?${query}`;
  };

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
        <form className="card grid gap-2 sm:grid-cols-5">
          <input className="field sm:col-span-2" name="q" defaultValue={params.q} placeholder="Code de commande" />
          <label className="text-xs text-slate-500">Du<input className="field" type="date" name="from" defaultValue={params.from} /></label>
          <label className="text-xs text-slate-500">Au<input className="field" type="date" name="to" defaultValue={params.to} /></label>
          {isAdmin && (
            <select className="field" name="preparer" defaultValue={params.preparer ?? ""}>
              <option value="">Tous les préparateurs</option>
              {preparers.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          )}
          <button className="btn btn-primary sm:col-span-4">Rechercher</button>
          <Link href="/orders" className="btn btn-secondary">Effacer</Link>
        </form>
        <p className="text-sm text-slate-500">{total} commande(s)</p>
        <OrderList orders={orders} error={error} />
        <div className="flex items-center justify-between">
          {page > 1 ? <Link href={link(page - 1)} className="btn btn-secondary">Précédent</Link> : <span />}
          <span className="text-sm">Page {page} / {pages}</span>
          {page < pages ? <Link href={link(page + 1)} className="btn btn-secondary">Suivant</Link> : <span />}
        </div>
      </main>
    </>
  );
}
