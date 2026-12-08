-- Restrict Data API table privileges to the minimum required by each RLS policy.
revoke all privileges on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

grant select on public.templates to anon, authenticated;
grant select on public.invitations to anon, authenticated;
grant select on public.invitation_events to anon, authenticated;

grant select, update on public.profiles to authenticated;
grant insert, update, delete on public.invitations to authenticated;
grant insert, update, delete on public.invitation_events to authenticated;
grant select, insert, update, delete on public.invitation_assets to authenticated;
grant select, insert, update, delete on public.invitation_guests to authenticated;
grant select, update on public.rsvp_responses to authenticated;
grant select on public.orders to authenticated;
grant select, update on public.custom_design_requests to authenticated;
