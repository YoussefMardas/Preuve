import Link from "next/link";
import { formatDate, formatTime } from "@/lib/utils/dates";
import type { OrderWithPreparer } from "@/types/database";

export function OrderList({ orders, error }: { orders: OrderWithPreparer[]; error?: boolean }) {
  if (error) return <p className="card text-red-700">Impossible de charger les commandes. Rechargez la page.</p>;
  if (!orders.length) return <p className="card text-slate-500">Aucune commande.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/orders/${o.id}`} className="card flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate font-mono font-semibold">{o.order_code}</span>
              <span className="block text-sm text-slate-500">
                {o.profiles?.full_name} · {formatDate(o.created_at)} à {formatTime(o.created_at)}
              </span>
            </span>
            <span className="shrink-0 text-right text-sm">
              <span className={o.status === "corrigee" ? "text-amber-700" : "text-emerald-700"}>
                {o.status === "corrigee" ? "Corrigée" : "Enregistrée"}
              </span>
              <span className="block text-slate-500 underline">Photo</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
