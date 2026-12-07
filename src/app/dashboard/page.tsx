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
        <Link href="/scanner" className="btn btn-primary min-h-40 text-center text-2xl">SCANNER UNE COMMANDE</Link>
        <Link href="/scanner?mode=manuel" className="btn btn-secondary">SAISIR UN CODE MANUELLEMENT</Link>
        <h2 className="mt-2 font-semibold">Vos dernières commandes</h2>
        <OrderList orders={orders} error={error} />
      </main>
    </>
  );
}
