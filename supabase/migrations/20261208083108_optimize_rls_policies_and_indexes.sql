-- Tune RLS claim evaluation and add the missing orders foreign-key index.
drop policy if exists "templates_read_published" on public.templates;
create policy "templates_read_published" on public.templates
for select to anon, authenticated
using (is_published or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "templates_admin_insert" on public.templates;
create policy "templates_admin_insert" on public.templates
for insert to authenticated
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "templates_admin_update" on public.templates;
create policy "templates_admin_update" on public.templates
for update to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "templates_admin_delete" on public.templates;
create policy "templates_admin_delete" on public.templates
for delete to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "custom_requests_read_own" on public.custom_design_requests;
drop policy if exists "custom_requests_admin_read" on public.custom_design_requests;
create policy "custom_requests_read_own_or_admin" on public.custom_design_requests
for select to authenticated
using ((select auth.uid()) = user_id or ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "custom_requests_admin_update" on public.custom_design_requests;
create policy "custom_requests_admin_update" on public.custom_design_requests
for update to authenticated
using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

create index if not exists orders_invitation_idx on public.orders (invitation_id);
