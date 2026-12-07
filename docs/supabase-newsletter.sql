-- Subscrições da newsletter (rodapé do site). Aplicado em 2026-11-11.
-- Visitantes só podem inserir; só comercial@navel.pt (área reservada) lê e apaga.
create table public.newsletter_subscribers (
  id bigint generated always as identity primary key,
  email text not null check (char_length(email) <= 254 and email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  origem text check (char_length(origem) <= 200),
  idioma text check (char_length(idioma) <= 5),
  created_at timestamptz not null default now()
);
create unique index newsletter_subscribers_email_key on public.newsletter_subscribers (lower(email));
alter table public.newsletter_subscribers enable row level security;

create policy newsletter_insert_public on public.newsletter_subscribers
  for insert to anon, authenticated with check (true);
create policy newsletter_select_admin on public.newsletter_subscribers
  for select to authenticated using (((select auth.jwt()) ->> 'email') = 'comercial@navel.pt');
create policy newsletter_delete_admin on public.newsletter_subscribers
  for delete to authenticated using (((select auth.jwt()) ->> 'email') = 'comercial@navel.pt');

grant insert on public.newsletter_subscribers to anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;
