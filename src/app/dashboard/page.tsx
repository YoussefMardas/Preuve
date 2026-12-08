import Link from "next/link";
import { OrderList } from "@/components/orders/OrderList";
import { Header } from "@/components/ui/Header";
import { requireProfile } from "@/lib/auth/session";
import { listOrders } from "@/lib/orders/queries";

export default async function DashboardPage() {
  const profile = await requireProfile();
  const { orders, error } = await listOrders({ preparer: profile.id, pageSize: 8 });
  return (
    <>
      <Header profile={profile} />
      <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">
        <Link href="/scanner" className="btn btn-primary min-h-44 flex-col gap-3 rounded-3xl text-xl">
          <svg viewBox="0 0 24 24" className="h-14 w-14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9v6M12 9v6M16 9v6" />
          </svg>
          SCANNER UNE COMMANDE
        </Link>
        <h2 className="mt-2 text-lg font-bold">Vos dernières commandes</h2>
        <OrderList orders={orders} error={error} />
      </main>
    </>
  );
}
