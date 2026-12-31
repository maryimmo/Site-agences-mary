-- À coller une fois dans Supabase > SQL Editor, puis « Run »
create table public.demandes (
  id bigint generated always as identity primary key,
  cree_le timestamptz not null default now(),
  statut text not null default 'Nouvelle',   -- à modifier à la main : Contactée, Cliente, Sans suite…
  agence text not null,
  nom text not null,
  email text not null,
  telephone text not null,
  formule text not null,
  demarrage date,
  mode_realisation text,
  mode_contact text,
  date_souhaitee date,
  creneau text,
  message text,
  notification_envoyee boolean not null default false,
  ip_hash text
);
-- Aucune règle d'accès public : seul le serveur (clé secrète) peut lire et écrire.
alter table public.demandes enable row level security;
revoke all on public.demandes from anon, authenticated;
