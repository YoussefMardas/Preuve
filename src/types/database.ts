export type Role = "admin" | "preparateur";
export type OrderStatus = "enregistree" | "corrigee";

export interface Profile {
  id: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  photo_path: string;
  prepared_by: string;
  status: OrderStatus;
  client_request_id: string;
  created_at: string;
}

export type OrderWithPreparer = Order & { profiles: { full_name: string } | null };

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  order_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
  profiles: { full_name: string } | null;
}

export interface DashboardStats {
  total: number;
  today: number;
  week: number;
  active_preparers: number;
  per_preparer: { id: string; full_name: string; total: number; week: number }[];
}
