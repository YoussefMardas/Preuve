import Link from "next/link";
import { formatDate, formatTime } from "@/lib/utils/dates";
import type { OrderWithPreparer } from "@/types/database";

export function OrderList({ orders, error }: { orders: OrderWithPreparer[]; error?: boolean }) {
  if (error) return <p className="card text-red-700">Impossible de charger les commandes. Rechargez la page.</p>;
  if (!orders.length) return <p className="card text-muted">Aucune commande.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/orders/${o.id}`} className="card flex items-center justify-between gap-3">
            <span className="min-w-0">
              <span className="block truncate font-mono font-semibold">{o.order_code}</span>
              <span className="block text-sm text-muted">
                {o.profiles?.full_name} · {formatDate(o.created_at)} à {formatTime(o.created_at)}
              </span>
            </span>
            <span className="shrink-0 text-right text-sm">
              <span className={`badge ${o.status === "corrigee" ? "bg-brand-soft text-amber-800" : "bg-accent-soft text-accent"}`}>
                {o.status === "corrigee" ? "Corrigée" : "Enregistrée"}
              </span>
              <span className="mt-1 block font-semibold text-accent">Photo ›</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
