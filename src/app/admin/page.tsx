import Link from "next/link";
import { StatCard } from "@/components/dashboard/StatCard";
import { OrderList } from "@/components/orders/OrderList";
import { Header } from "@/components/ui/Header";
import { requireAdmin } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/queries";
import { createClient } from "@/lib/supabase/server";
import { TIMEZONE } from "@/lib/utils/dates";
import type { DashboardStats } from "@/types/database";

export default async function AdminPage() {
  const profile = await requireAdmin();
  const supabase = await createClient();
  const [{ data }, latest] = await Promise.all([
    supabase.rpc("dashboard_stats", { p_timezone: TIMEZONE }),
    listOrders({ pageSize: 10 }),
  ]);
  const stats = data as DashboardStats | null;

  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto flex max-w-5xl flex-col gap-4 p-4">
        <form action="/orders" className="flex gap-2">
          <input className="field" name="q" placeholder="Rechercher un code Glovo" />
          <button className="btn btn-primary">Chercher</button>
        </form>
        {!stats ? (
          <p className="card text-red-700">Statistiques indisponibles. Rechargez la page.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Total" value={stats.total} />
              <StatCard label="Aujourd'hui" value={stats.today} />
              <StatCard label="Cette semaine" value={stats.week} />
              <StatCard label="Préparateurs actifs" value={stats.active_preparers} />
            </div>
            <section className="card overflow-x-auto">
              <h2 className="mb-2 font-semibold">Preuves par préparateur</h2>
              <table className="w-full text-sm">
                <thead className="text-left text-slate-500"><tr><th>Préparateur</th><th>Semaine</th><th>Total</th></tr></thead>
                <tbody>
                  {stats.per_preparer.map((p) => (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="py-2"><Link className="underline" href={`/orders?preparer=${p.id}`}>{p.full_name}</Link></td>
                      <td>{p.week}</td>
                      <td>{p.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
        <h2 className="font-semibold">Dernières commandes</h2>
        <OrderList orders={latest.orders} error={latest.error} />
        <Link href="/orders" className="btn btn-secondary">Tout l'historique et les filtres</Link>
      </main>
    </>
  );
}
