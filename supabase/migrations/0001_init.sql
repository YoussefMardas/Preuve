-- Preuves de préparation Glovo : schéma, sécurité et stockage
create extension if not exists pg_trgm;

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete restrict,
  full_name text not null default '',
  role text not null default 'preparateur' check (role in ('admin','preparateur')),
  -- Inactif par défaut : un compte n'ouvre aucun accès tant qu'un admin ne l'a pas activé.
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique
    check (order_code = upper(order_code) and order_code ~ '^[A-Z0-9#_./-]{3,64}$'),
  photo_path text not null unique,
  prepared_by uuid not null references public.profiles(id),
  status text not null default 'enregistree' check (status in ('enregistree','corrigee')),
  -- Identifiant de tentative : permet de réessayer sans créer de doublon.
  client_request_id uuid not null unique,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  action text not null,
  order_id uuid references public.orders(id),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index orders_created_at_idx on public.orders (created_at desc);
create index orders_prepared_by_idx on public.orders (prepared_by, created_at desc);
create index orders_code_trgm_idx on public.orders using gin (order_code gin_trgm_ops);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);
create index audit_logs_order_idx on public.audit_logs (order_id);

-- ---------- Profil automatique ----------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Intégrité des preuves ----------
-- La date est toujours celle du serveur de base de données.
create function public.force_server_timestamp() returns trigger
language plpgsql as $$
begin
  new.created_at := now();
  return new;
end $$;

create trigger orders_server_time before insert on public.orders
  for each row execute function public.force_server_timestamp();
create trigger audit_server_time before insert on public.audit_logs
  for each row execute function public.force_server_timestamp();

create function public.forbid_change() returns trigger
language plpgsql as $$
begin
  raise exception 'Opération interdite sur % : les preuves et journaux sont conservés', tg_table_name;
end $$;

create trigger orders_no_delete before delete on public.orders
  for each row execute function public.forbid_change();
create trigger orders_no_truncate before truncate on public.orders
  for each statement execute function public.forbid_change();
create trigger audit_no_change before update or delete on public.audit_logs
  for each row execute function public.forbid_change();
create trigger audit_no_truncate before truncate on public.audit_logs
  for each statement execute function public.forbid_change();

-- Une preuve ne change que via replace_order_proof(), qui journalise.
create function public.guard_order_update() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('app.correction', true), '') <> 'on' then
    raise exception 'Modification interdite : utiliser la procédure de correction';
  end if;
  if new.id <> old.id or new.created_at <> old.created_at
     or new.prepared_by <> old.prepared_by
     or new.client_request_id <> old.client_request_id then
    raise exception 'Date, auteur et identifiants non modifiables';
  end if;
  return new;
end $$;

create trigger orders_guard_update before update on public.orders
  for each row execute function public.guard_order_update();

-- ---------- Fonctions de rôle ----------
create function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and is_active)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and is_active and role = 'admin')
$$;

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.audit_logs enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy orders_select on public.orders for select to authenticated
  using (public.is_admin() or (prepared_by = auth.uid() and public.is_active_user()));

create policy audit_select on public.audit_logs for select to authenticated
  using (public.is_admin());

-- Aucune politique INSERT/UPDATE/DELETE : toutes les écritures passent par le serveur.
revoke all on public.profiles, public.orders, public.audit_logs from anon, authenticated;
grant select on public.profiles, public.orders, public.audit_logs to authenticated;
grant select, insert, update on public.profiles to service_role;
grant select, insert, update on public.orders to service_role;
grant select, insert on public.audit_logs to service_role;

-- ---------- Correction exceptionnelle (admin) ----------
create function public.replace_order_proof(
  p_order_id uuid, p_actor uuid, p_new_code text, p_new_photo_path text, p_reason text
) returns void
language plpgsql security definer set search_path = public as $$
declare v_old orders%rowtype;
begin
  if not exists (select 1 from profiles where id = p_actor and is_active and role = 'admin') then
    raise exception 'Réservé aux administrateurs';
  end if;
  if length(trim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Motif obligatoire';
  end if;

  select * into v_old from orders where id = p_order_id for update;
  if not found then raise exception 'Commande introuvable'; end if;

  perform set_config('app.correction', 'on', true);
  update orders set
    order_code = coalesce(p_new_code, order_code),
    photo_path = coalesce(p_new_photo_path, photo_path),
    status = 'corrigee'
  where id = p_order_id;
  perform set_config('app.correction', 'off', true);

  insert into audit_logs (user_id, action, order_id, details)
  values (p_actor, 'preuve_corrigee', p_order_id, jsonb_build_object(
    'reason', trim(p_reason),
    'old_code', v_old.order_code,
    'new_code', coalesce(p_new_code, v_old.order_code),
    'old_photo_path', v_old.photo_path,
    'new_photo_path', coalesce(p_new_photo_path, v_old.photo_path)
  ));
end $$;

revoke all on function public.replace_order_proof(uuid, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.replace_order_proof(uuid, uuid, text, text, text) to service_role;

-- ---------- Statistiques ----------
create function public.dashboard_stats(p_timezone text default 'Africa/Casablanca')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_today timestamptz; v_week timestamptz;
begin
  if not is_admin() then raise exception 'Réservé aux administrateurs'; end if;
  v_today := date_trunc('day', now() at time zone p_timezone) at time zone p_timezone;
  v_week := date_trunc('week', now() at time zone p_timezone) at time zone p_timezone;

  return jsonb_build_object(
    'total', (select count(*) from orders),
    'today', (select count(*) from orders where created_at >= v_today),
    'week', (select count(*) from orders where created_at >= v_week),
    'active_preparers', (select count(*) from profiles where role = 'preparateur' and is_active),
    'per_preparer', coalesce((
      select jsonb_agg(t order by t.total desc, t.full_name) from (
        select p.id, p.full_name, count(o.id) as total,
               count(o.id) filter (where o.created_at >= v_week) as week
        from profiles p left join orders o on o.prepared_by = p.id
        group by p.id, p.full_name, p.role
        having p.role = 'preparateur' or count(o.id) > 0
      ) t), '[]'::jsonb)
  );
end $$;

revoke all on function public.dashboard_stats(text) from public, anon;
grant execute on function public.dashboard_stats(text) to authenticated;

-- ---------- Stockage ----------
-- Bucket privé, sans aucune politique pour les clients : seul le serveur y accède
-- et délivre des URL signées de courte durée après contrôle des droits.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-proofs', 'order-proofs', false, 4194304, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = 4194304, allowed_mime_types = array['image/jpeg'];
