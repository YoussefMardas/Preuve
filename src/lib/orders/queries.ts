import "server-only";
import { createClient } from "@/lib/supabase/server";
import { startOfDayUtc } from "@/lib/utils/dates";
import { normalizeOrderCode } from "@/lib/utils/order-code";
import type { OrderWithPreparer } from "@/types/database";

export interface OrderFilters {
  q?: string;
  from?: string;
  to?: string;
  preparer?: string;
  page?: number;
  pageSize?: number;
}

/** Liste paginée ; la session de l'utilisateur limite les lignes visibles (RLS). */
export async function listOrders({ q, from, to, preparer, page = 1, pageSize = 25 }: OrderFilters) {
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select("*, profiles(full_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);

  const code = normalizeOrderCode(q ?? "");
  // % et _ sont des jokers LIKE : on les échappe.
  if (code) query = query.ilike("order_code", `%${code.replace(/[\\%_]/g, "\\$&")}%`);
  const start = startOfDayUtc(from ?? "");
  const end = startOfDayUtc(to ?? "", 1);
  if (start) query = query.gte("created_at", start);
  if (end) query = query.lt("created_at", end);
  if (preparer) query = query.eq("prepared_by", preparer);

  const { data, count, error } = await query;
  return {
    orders: (data ?? []) as unknown as OrderWithPreparer[],
    total: count ?? 0,
    error: Boolean(error),
  };
}
