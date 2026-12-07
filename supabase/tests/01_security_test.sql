\set ON_ERROR_STOP on
\set QUIET on
-- Vérifie les règles de sécurité. Toute assertion fausse arrête le script.
create function public.expect_error(p_sql text, p_label text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    raise notice 'OK  refusé : %', p_label; return;
  end;
  raise exception 'ÉCHEC : % aurait dû être refusé', p_label;
end $$;

create function public.expect(p_ok boolean, p_label text) returns void
language plpgsql as $$
begin
  if p_ok is not true then raise exception 'ÉCHEC : %', p_label; end if;
  raise notice 'OK  %', p_label;
end $$;
grant execute on function public.expect(boolean, text), public.expect_error(text, text)
  to authenticated, service_role, anon;

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-0000000000b1', '{"full_name":"Prep 1"}'),
  ('00000000-0000-0000-0000-0000000000b2', '{"full_name":"Prep 2"}');
select expect((select count(*) = 3 and bool_and(not is_active) from profiles), 'nouveaux comptes inactifs');
update profiles set is_active = true;
update profiles set role = 'admin' where full_name = 'Admin';

set role service_role;
insert into orders (order_code, photo_path, prepared_by, client_request_id, created_at)
values ('ABCD-1234', '2026/12/a.jpg', '00000000-0000-0000-0000-0000000000b1', gen_random_uuid(), '2000-01-01');
insert into orders (order_code, photo_path, prepared_by, client_request_id)
values ('WXYZ-9999', '2026/12/b.jpg', '00000000-0000-0000-0000-0000000000b2', gen_random_uuid());
select expect((select min(created_at) > now() - interval '1 minute' from orders), 'date imposée par le serveur');
select expect_error($q$insert into orders (order_code, photo_path, prepared_by, client_request_id)
  values ('ABCD-1234','x.jpg','00000000-0000-0000-0000-0000000000b2', gen_random_uuid())$q$, 'doublon de code');
select expect_error($q$update orders set photo_path = 'z.jpg'$q$, 'modification directe, même par le serveur');
select expect_error($q$delete from orders$q$, 'suppression par le serveur');
select expect_error($q$select replace_order_proof((select id from orders limit 1),
  '00000000-0000-0000-0000-0000000000b1', null, 'n.jpg', 'motif valable')$q$, 'correction par un préparateur');
select replace_order_proof((select id from orders where order_code = 'ABCD-1234'),
  '00000000-0000-0000-0000-00000000000a', null, '2026/12/c.jpg', 'photo floue');
select expect((select status = 'corrigee' and photo_path = '2026/12/c.jpg' from orders where order_code = 'ABCD-1234'),
  'correction admin appliquée');
select expect((select details->>'old_photo_path' = '2026/12/a.jpg' from audit_logs), 'ancienne photo tracée');
select expect_error($q$delete from audit_logs$q$, 'effacement du journal');
reset role;

set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
select expect((select count(*) = 1 from orders), 'un préparateur ne voit que ses commandes');
select expect((select count(*) = 1 from profiles), 'un préparateur ne voit que son profil');
select expect((select count(*) = 0 from audit_logs), 'journal invisible au préparateur');
select expect_error($q$delete from orders$q$, 'suppression par un préparateur');
select expect_error($q$update orders set order_code = 'HACK'$q$, 'modification par un préparateur');
select expect_error($q$update profiles set role = 'admin'$q$, 'auto-promotion en admin');
select expect_error($q$insert into orders (order_code, photo_path, prepared_by, client_request_id)
  values ('FAUX-0001','f.jpg','00000000-0000-0000-0000-0000000000b1', gen_random_uuid())$q$, 'insertion directe');
select expect_error($q$select dashboard_stats()$q$, 'statistiques pour un préparateur');
select expect_error($q$select replace_order_proof(gen_random_uuid(),
  '00000000-0000-0000-0000-00000000000a', null, null, 'usurpation')$q$, 'appel direct de la correction');

set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
select expect((select count(*) = 2 from orders), 'l''admin voit tout');
select expect((dashboard_stats()->>'total')::int = 2 and (dashboard_stats()->>'today')::int = 2
  and (dashboard_stats()->>'active_preparers')::int = 2, 'statistiques correctes');
reset role;

update profiles set is_active = false where full_name = 'Prep 1';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
select expect((select count(*) = 0 from orders), 'compte désactivé : plus aucun accès');
reset role;

set role anon;
select expect_error($q$select * from orders$q$, 'lecture sans connexion');
reset role;
